package hu.bme.dsk.features.eventlog

import com.jayway.jsonpath.JsonPath
import hu.bme.dsk.features.users.LoginProvider
import hu.bme.dsk.features.users.UserEntity
import hu.bme.dsk.features.users.UserRole
import hu.bme.dsk.security.login.ExternalProfile
import hu.bme.dsk.security.login.LoginService
import hu.bme.dsk.support.IntegrationTest
import hu.bme.dsk.support.exactly
import hu.bme.dsk.support.local
import org.hamcrest.Matchers.nullValue
import org.junit.jupiter.api.Test
import org.springframework.beans.factory.annotation.Autowired
import org.springframework.test.web.servlet.ResultActionsDsl
import java.time.Duration
import kotlin.test.assertEquals
import kotlin.test.assertFalse

class EventLogIntegrationTest : IntegrationTest() {

    @Autowired private lateinit var loginService: LoginService

    private val anna by lazy { createUser("Anna") }
    private val bela by lazy { createUser("Béla") }
    private val gymManager by lazy { createUser("Geri", UserRole.GYM_RENTER) }
    private val equipmentManager by lazy { createUser("Lili", UserRole.EQUIPMENT_RENTER) }
    private val blogger by lazy { createUser("Hugó", UserRole.BLOGGER) }
    private val admin by lazy { createUser("Admin", UserRole.ADMIN) }

    private fun ResultActionsDsl.id(): String {
        andExpect { status { is2xxSuccessful() } }
        return JsonPath.read(andReturn().response.contentAsString, "$.id")
    }

    /** Every event gets its own time, so their order is known. */
    private fun <T> next(event: () -> T): T {
        clock.now = clock.now.plus(Duration.ofMinutes(1))
        return event()
    }

    private fun login(user: UserEntity) =
        loginService.login(ExternalProfile(LoginProvider.AUTHSCH, user.authId!!, user.displayName, user.email))

    private fun book(user: UserEntity, start: String, end: String) = post(
        "/api/gym-reservations",
        user,
        """{"title": "Edzés", "startTime": "${local(start)}", "endTime": "${local(end)}"}""",
    ).id()

    private fun requestBall(user: UserEntity): String {
        val ball = createEquipment("Focilabda", 5)
        return post(
            "/api/rentings",
            user,
            """
            {"startTime": "${local("2027-01-05T10:00")}", "endTime": "${local("2027-01-05T12:00")}",
             "items": [{"equipmentId": "${ball.id}", "count": 3}]}
            """,
        ).id()
    }

    private fun messages(user: UserEntity, query: String = ""): List<String> {
        val result = get("/api/logs?size=100&$query", user).andExpect { status { isOk() } }.andReturn()
        return JsonPath.read(result.response.contentAsString, "$.items[*].message")
    }

    /** One event of each area, by different people. */
    private fun createEvents() {
        next { login(anna) }
        val booking = next { book(anna, "2027-01-05T10:00", "2027-01-05T12:00") }
        next { post("/api/admin/gym-reservations/$booking/cancel", gymManager).andExpect { status { isOk() } } }
        val renting = next { requestBall(bela) }
        next {
            patch("/api/admin/rentings/$renting/status", equipmentManager, """{"status": "ACCEPTED"}""")
                .andExpect { status { isOk() } }
        }
        next {
            post("/api/news", blogger, """{"title": "Bajnokság", "content": "Szöveg"}""")
                .andExpect { status { isCreated() } }
        }
        next {
            put("/api/admin/users/${anna.id}/roles", admin, """{"roles": []}""").andExpect { status { isOk() } }
            put("/api/admin/users/${bela.id}/roles", admin, """{"roles": ["BLOGGER"]}""")
                .andExpect { status { isOk() } }
        }
        next { login(gymManager) }
    }

    /**
     * Tests: Anna logs in and books, then a gym manager cancels her booking. A new user looks at the log,
     * too.
     * Expected: Anna sees these three, newest first, each with the name and role of who did it. She sees
     * nothing of others, and the new user sees nothing at all.
     */
    @Test
    fun `users see their own events and what managers did to their things`() {
        createEvents()

        assertEquals(listOf(CANCELLED, BOOKED, LOGIN), messages(anna))
        get("/api/logs", anna).andExpect {
            jsonPath("$.items[*].actorName") { value(exactly("Geri", "Anna", "Anna")) }
            jsonPath("$.items[*].actorRole") { value(exactly("GYM_RENTER", "USER", "USER")) }
            jsonPath("$.items[*].affectedUserName") { value(exactly("Anna", "Anna", "Anna")) }
        }
        assertEquals(emptyList(), messages(createUser("Új")))
    }

    /**
     * Tests: A member of the club books the gym.
     * Expected: The entry shows the membership, although it allowed nothing more.
     */
    @Test
    fun `the own events of a member show the membership`() {
        val member = createUser("Tamás", UserRole.MEMBER)
        next { book(member, "2027-01-05T10:00", "2027-01-05T12:00") }
        get("/api/logs", member).andExpect { jsonPath("$.items[*].actorRole") { value(exactly("MEMBER")) } }
    }

    /**
     * Tests: The logs of the gym manager, the equipment manager and the blogger after events in every area.
     * Expected: Each sees all events of the own area, by users and managers. The gym manager also sees the own login, but
     * nobody sees the login of Anna.
     */
    @Test
    fun `managers see their whole area and their own events`() {
        createEvents()

        assertEquals(listOf(LOGIN, CANCELLED, BOOKED), messages(gymManager))
        assertEquals(listOf(ACCEPTED, REQUESTED), messages(equipmentManager))
        assertEquals(listOf(ARTICLE), messages(blogger))
    }

    /**
     * Tests: The log of an admin after events in every area, then after the admin has published an article.
     * Expected: All events of everybody, newest first. The article of the admin is logged with the role ADMIN, that of
     * the blogger with BLOGGER. An article has no affected user.
     */
    @Test
    fun `admins see everything and act as admins in every area`() {
        createEvents()
        assertEquals(listOf(LOGIN, ROLES, ARTICLE, ACCEPTED, REQUESTED, CANCELLED, BOOKED, LOGIN), messages(admin))

        next {
            post("/api/news", admin, """{"title": "Felújítás", "content": "Szöveg"}""")
                .andExpect { status { isCreated() } }
        }
        get("/api/logs?category=NEWS", admin).andExpect {
            jsonPath("$.items[*].actorRole") { value(exactly("ADMIN", "BLOGGER")) }
            jsonPath("$.items[0].affectedUserName") { value(nullValue()) }
        }
    }

    /**
     * Tests: Filters by two categories in both notations, by name, by e-mail address, and combined, as an
     * admin and as a gym manager.
     * Expected: A person is found as the one who did it and as the one affected. The filters never show the
     * gym manager anything of other areas, or logins of others.
     */
    @Test
    fun `managers can filter by user and several categories, but only within what they may see`() {
        createEvents()

        assertEquals(listOf(ARTICLE, CANCELLED, BOOKED), messages(admin, "category=GYM&category=NEWS"))
        assertEquals(listOf(ARTICLE, CANCELLED, BOOKED), messages(admin, "category=GYM,NEWS"))
        // Both as the actor and as the affected user, by name or e-mail address.
        assertEquals(listOf(CANCELLED, BOOKED, LOGIN), messages(admin, "q=ANNA"))
        assertEquals(listOf(ACCEPTED), messages(admin, "q=lili@"))
        assertEquals(listOf(ARTICLE), messages(admin, "q=hug&category=NEWS"))

        assertEquals(emptyList(), messages(gymManager, "category=RENTING"))
        assertEquals(listOf(CANCELLED, BOOKED), messages(gymManager, "q=anna"))
        assertEquals(listOf(LOGIN), messages(gymManager, "category=LOGIN"))
    }

    /**
     * Tests: A user with events on two days filters by day, by user, by category, and with an invalid date.
     * Expected: The days work and both ends are included. Filtering by user or category is 403, unless it is
     * empty. The invalid date is 400.
     */
    @Test
    fun `plain users can only filter by day`() {
        next { login(anna) }
        clock.now = clock.now.plus(Duration.ofDays(1))
        next { book(anna, "2027-01-06T10:00", "2027-01-06T12:00") }

        assertEquals(listOf(LOGIN), messages(anna, "to=2027-01-04"))
        assertEquals(1, messages(anna, "from=2027-01-05").size)
        assertEquals(2, messages(anna, "from=2027-01-04&to=2027-01-05").size)
        assertEquals(2, messages(anna, "q=&category=").size)

        get("/api/logs?q=anna", anna).andExpect { status { isForbidden() } }
        get("/api/logs?category=GYM", anna).andExpect { status { isForbidden() } }
        get("/api/logs?from=tegnap", anna).andExpect { status { isBadRequest() } }
    }

    /**
     * Tests: One login at 23:59 and one at 00:00, filtered by each of the two days.
     * Expected: Exactly one event on each day.
     */
    @Test
    fun `days begin and end at midnight in Budapest`() {
        clock.now = local("2027-01-04T23:59")
        login(anna)
        clock.now = local("2027-01-05T00:00")
        login(anna)

        assertEquals(1, messages(anna, "from=2027-01-04&to=2027-01-04").size)
        assertEquals(1, messages(anna, "from=2027-01-05&to=2027-01-05").size)
    }

    /**
     * Tests: The whole answer that an admin gets after events in every area.
     * Expected: There is no @ character in it.
     */
    @Test
    fun `the log contains no e-mail addresses`() {
        createEvents()
        assertFalse("@" in get("/api/logs?size=100", admin).andReturn().response.contentAsString)
    }

    /**
     * Tests: Anna books a slot, then Béla fails to book the same one.
     * Expected: Only the booking of Anna is logged.
     */
    @Test
    fun `failed actions leave no entry`() {
        book(anna, "2027-01-05T10:00", "2027-01-05T12:00")
        post(
            "/api/gym-reservations",
            bela,
            """{"title": "Edzés", "startTime": "${local("2027-01-05T10:00")}", "endTime": "${local("2027-01-05T12:00")}"}""",
        ).andExpect { status { isConflict() } }
        assertEquals(listOf(BOOKED), eventMessages())
    }

    private companion object {
        const val LOGIN = "Belépés (AuthSCH)"
        const val BOOKED = "Foglalás: 2027. 01. 05. 10:00 - 2027. 01. 05. 12:00"
        const val CANCELLED = "Visszavont foglalás: 2027. 01. 05. 10:00 - 2027. 01. 05. 12:00"
        const val REQUESTED = "Bérlési kérés: 2027. 01. 05. 10:00 - 2027. 01. 05. 12:00 (Focilabda 3 db)"
        const val ACCEPTED = "Bérlés kérve -> elfogadva: 2027. 01. 05. 10:00 - 2027. 01. 05. 12:00"
        const val ARTICLE = "Új hír: Bajnokság"
        const val ROLES = "Jogok: felhasználó -> tag, hír felelős"
    }
}
