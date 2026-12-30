package hu.bme.dsk.features.gymbooking

import com.jayway.jsonpath.JsonPath
import hu.bme.dsk.features.users.UserEntity
import hu.bme.dsk.features.users.UserRole
import hu.bme.dsk.shared.Period
import hu.bme.dsk.support.IntegrationTest
import hu.bme.dsk.support.exactly
import hu.bme.dsk.support.local
import org.junit.jupiter.api.Test
import org.junit.jupiter.api.assertThrows
import org.springframework.beans.factory.annotation.Autowired
import org.springframework.dao.DataIntegrityViolationException
import org.springframework.test.web.servlet.ResultActionsDsl
import kotlin.test.assertEquals

class ReservationIntegrationTest : IntegrationTest() {

    @Autowired private lateinit var reservationService: ReservationService

    @Autowired private lateinit var reservationRepository: ReservationRepository

    private val anna by lazy { createUser("Anna") }
    private val bela by lazy { createUser("Béla") }
    private val manager by lazy { createUser("Bendegúz", UserRole.GYM_RENTER) }

    private fun json(start: String, end: String, title: String = "Edzés") =
        """{"title": "$title", "startTime": "${local(start)}", "endTime": "${local(end)}"}"""

    private fun book(user: UserEntity, start: String, end: String, title: String = "Edzés") =
        post("/api/gym-reservations", user, json(start, end, title))

    private fun ResultActionsDsl.id(): String {
        andExpect { status { isCreated() } }
        return JsonPath.read(andReturn().response.contentAsString, "$.id")
    }

    /**
     * Tests: Anna books 10:00-12:00, then Béla tries the same slot, slots overlapping its start or end, one
     * around it, and the two slots that only touch it.
     * Expected: Anna's booking is BOOKED without an approval. Every overlap is 409 with a Hungarian message,
     * the touching slots are booked.
     */
    @Test
    fun `a free slot is booked at once, a taken one is refused`() {
        book(anna, "2027-01-05T10:00", "2027-01-05T12:00").andExpect {
            status { isCreated() }
            jsonPath("$.status") { value("BOOKED") }
        }
        for ((start, end) in listOf("10:00" to "12:00", "11:30" to "13:00", "09:00" to "10:30", "09:00" to "13:00")) {
            book(bela, "2027-01-05T$start", "2027-01-05T$end").andExpect {
                status { isConflict() }
                jsonPath("$.detail") { value("Ez az időpont már foglalt.") }
            }
        }
        book(bela, "2027-01-05T12:00", "2027-01-05T13:00").id()
        book(bela, "2027-01-05T09:00", "2027-01-05T10:00").id()
    }

    /**
     * Tests: Invalid bookings sent straight to the API: reversed, in the past, 5 hours long, without a
     * title, with a too long one, and for today.
     * Expected: All but the last are 400 for users and managers alike. Today is 400 for a user but 201 for a
     * manager.
     */
    @Test
    fun `the rules are enforced by the server`() {
        for (user in listOf(anna, manager)) {
            book(user, "2027-01-05T12:00", "2027-01-05T10:00").andExpect { status { isBadRequest() } }
            book(user, "2027-01-03T10:00", "2027-01-03T12:00").andExpect { status { isBadRequest() } }
            book(user, "2027-01-05T10:00", "2027-01-05T15:00").andExpect { status { isBadRequest() } }
            for (title in listOf(" ", "a".repeat(61))) {
                book(user, "2027-01-05T10:00", "2027-01-05T12:00", title).andExpect {
                    status { isBadRequest() }
                    jsonPath("$.fieldErrors.title") { exists() }
                }
            }
        }
        book(anna, "2027-01-04T18:00", "2027-01-04T20:00").andExpect { status { isBadRequest() } }
        book(manager, "2027-01-04T18:00", "2027-01-04T20:00").andExpect { status { isCreated() } }
    }

    /**
     * Tests: The calendar of one week, opened by a guest, a user, an equipment manager and a gym manager. A
     * third booking belongs to the next week.
     * Expected: Only the two bookings of the week are listed, and everybody sees their titles. The guest gets
     * nothing else about them. The user recognises the own one, but gets no name or id for the other. The
     * equipment manager sees no names either, the gym manager sees name and e-mail address. The booking rules
     * are included and depend on the role.
     */
    @Test
    fun `everybody sees the title of a booking, only managers see by whom`() {
        val annas = book(anna, "2027-01-05T10:00", "2027-01-05T12:00").id()
        book(bela, "2027-01-10T22:00", "2027-01-11T00:00", " Köredzés ").id()
        book(bela, "2027-01-11T08:00", "2027-01-11T09:00").id()

        val url = "/api/gym-reservations/calendar?from=2027-01-04"
        val asGuest = get(url).andExpect {
            status { isOk() }
            jsonPath("$.slots[*].title") { value(exactly("Edzés", "Köredzés")) }
            jsonPath("$.slots[*].own") { value(exactly(false, false)) }
            jsonPath("$.slots[0].reservationId") { value(null) }
            jsonPath("$.slots[0].user") { value(null) }
            jsonPath("$.rules.firstBookableDay") { value("2027-01-05") }
        }.andReturn().response.contentAsString
        for (secret in listOf("Anna", "Béla", "@", annas)) assertEquals(false, secret in asGuest)

        val body = get(url, anna).andExpect {
            status { isOk() }
            jsonPath("$.slots.length()") { value(2) }
            jsonPath("$.slots[0].own") { value(true) }
            jsonPath("$.slots[0].reservationId") { value(annas) }
            jsonPath("$.slots[1].own") { value(false) }
            jsonPath("$.slots[1].reservationId") { value(null) }
            jsonPath("$.slots[1].user") { value(null) }
            jsonPath("$.rules.firstBookableDay") { value("2027-01-05") }
            jsonPath("$.rules.lastBookableDay") { value("2027-01-18") }
            jsonPath("$.rules.maxDurationMinutes") { value(240) }
        }.andReturn().response.contentAsString
        assertEquals(false, "Béla" in body)

        get(url, createUser("Lili", UserRole.EQUIPMENT_RENTER)).andExpect {
            jsonPath("$.slots[0].user") { value(null) }
        }
        get(url, manager).andExpect {
            jsonPath("$.slots[0].user.displayName") { value("Anna") }
            jsonPath("$.slots[0].user.email") { value("anna@example.com") }
            jsonPath("$.rules.firstBookableDay") { value("2027-01-04") }
        }
    }

    /**
     * Tests: Cancelling somebody else's booking, the own one, the own one again, and one that is just
     * starting.
     * Expected: 404 for somebody else's, 200 and CANCELLED for the own, 409 for the second time and after the
     * start. The freed slot can be booked again, and the cancelled booking stays in the history.
     */
    @Test
    fun `an own booking can be cancelled until it starts`() {
        val id = book(anna, "2027-01-05T10:00", "2027-01-05T12:00").id()
        post("/api/gym-reservations/$id/cancel", bela).andExpect { status { isNotFound() } }
        post("/api/gym-reservations/$id/cancel", anna).andExpect {
            status { isOk() }
            jsonPath("$.status") { value("CANCELLED") }
        }
        post("/api/gym-reservations/$id/cancel", anna).andExpect { status { isConflict() } }

        val again = book(bela, "2027-01-05T10:00", "2027-01-05T12:00").id()
        clock.now = local("2027-01-05T10:00")
        post("/api/gym-reservations/$again/cancel", bela).andExpect { status { isConflict() } }

        get("/api/gym-reservations/mine", anna).andExpect {
            jsonPath("$.items[*].status") { value(exactly("CANCELLED")) }
        }
    }

    /**
     * Tests: A manager moves Anna's booking onto another one, then to a place overlapping its own old one
     * with a new title, cancels it, and tries to move it again.
     * Expected: 409 for the conflict, 200 for the move and the cancellation, 409 for changing a cancelled
     * one. It is listed among the cancelled ones as not editable, and every successful step is in the event
     * log.
     */
    @Test
    fun `managers can move and cancel any booking, but not into a conflict`() {
        val annas = book(anna, "2027-01-05T10:00", "2027-01-05T12:00").id()
        book(bela, "2027-01-05T14:00", "2027-01-05T16:00").id()
        val url = "/api/admin/gym-reservations/$annas"

        put(url, manager, json("2027-01-05T13:00", "2027-01-05T15:00")).andExpect { status { isConflict() } }
        // Overlapping its own old place is fine.
        put(url, manager, json("2027-01-05T11:00", "2027-01-05T13:00", "Boxedzés")).andExpect {
            status { isOk() }
            jsonPath("$.reservation.title") { value("Boxedzés") }
            jsonPath("$.reservation.startTime") { value(local("2027-01-05T11:00").toString()) }
            jsonPath("$.user.displayName") { value("Anna") }
        }
        post("$url/cancel", manager).andExpect { status { isOk() } }
        put(url, manager, json("2027-01-05T11:00", "2027-01-05T13:00")).andExpect { status { isConflict() } }

        get("/api/admin/gym-reservations?status=CANCELLED&q=ann", manager).andExpect {
            jsonPath("$.totalElements") { value(1) }
            jsonPath("$.items[0].editable") { value(false) }
        }
        assertEquals(
            listOf(
                "Foglalás: 2027. 01. 05. 10:00 - 2027. 01. 05. 12:00",
                "Foglalás: 2027. 01. 05. 14:00 - 2027. 01. 05. 16:00",
                "Módosított foglalás: 2027. 01. 05. 10:00 - 2027. 01. 05. 12:00 -> " +
                    "2027. 01. 05. 11:00 - 2027. 01. 05. 13:00, cím: Edzés -> Boxedzés",
                "Visszavont foglalás: 2027. 01. 05. 11:00 - 2027. 01. 05. 13:00",
            ),
            eventMessages(),
        )
    }

    /**
     * Tests: A manager cancels a booking at the moment it ends.
     * Expected: 409, a finished booking cannot be changed.
     */
    @Test
    fun `past bookings are history`() {
        val id = book(anna, "2027-01-05T10:00", "2027-01-05T12:00").id()
        clock.now = local("2027-01-05T12:00")
        post("/api/admin/gym-reservations/$id/cancel", manager).andExpect { status { isConflict() } }
    }

    /**
     * Tests: Six users book the same slot at the same moment.
     * Expected: Exactly one succeeds, and exactly one booking is saved.
     */
    @Test
    fun `only one of several simultaneous bookings wins`() {
        val period = Period(local("2027-01-05T10:00"), local("2027-01-05T12:00"))
        val results = simultaneously((1..6).map { createUser("User $it") }) { reservationService.book("Edzés", period) }

        assertEquals(1, results.count { it.isSuccess })
        assertEquals(1, reservationRepository.count())
    }

    /**
     * Tests: Bookings saved directly, without the checks of the service.
     * Expected: Touching bookings and a cancelled one in the same slot are saved, an overlapping live one is
     * refused by the database.
     */
    @Test
    fun `the database itself forbids overlaps`() {
        fun save(from: String, to: String, status: ReservationStatus) = reservationRepository.saveAndFlush(
            ReservationEntity(anna, "Edzés", local("2027-01-05T$from"), local("2027-01-05T$to"), status),
        )
        save("10:00", "12:00", ReservationStatus.BOOKED)
        save("12:00", "13:00", ReservationStatus.BOOKED)
        save("10:00", "12:00", ReservationStatus.CANCELLED)
        assertThrows<DataIntegrityViolationException> { save("11:30", "12:30", ReservationStatus.BOOKED) }
    }
}
