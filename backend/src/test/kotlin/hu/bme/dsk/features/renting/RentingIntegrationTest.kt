package hu.bme.dsk.features.renting

import com.jayway.jsonpath.JsonPath
import hu.bme.dsk.features.equipment.EquipmentEntity
import hu.bme.dsk.features.users.UserEntity
import hu.bme.dsk.features.users.UserRole
import hu.bme.dsk.support.IntegrationTest
import hu.bme.dsk.support.exactly
import hu.bme.dsk.support.local
import org.hamcrest.Matchers.containsString
import org.junit.jupiter.api.Test
import org.springframework.beans.factory.annotation.Autowired
import org.springframework.http.HttpStatus
import org.springframework.test.web.servlet.ResultActionsDsl
import org.springframework.web.server.ResponseStatusException
import java.util.UUID
import kotlin.test.assertEquals

class RentingIntegrationTest : IntegrationTest() {

    @Autowired private lateinit var rentingService: RentingService

    @Autowired private lateinit var managementService: RentingManagementService

    private val anna by lazy { createUser("Anna") }
    private val manager by lazy { createUser("Lili", UserRole.EQUIPMENT_RENTER) }

    private fun request(
        user: UserEntity,
        start: String,
        end: String,
        vararg items: Pair<EquipmentEntity, Int>,
    ): ResultActionsDsl {
        val json = items.joinToString { (equipment, count) ->
            """{"equipmentId": "${equipment.id}", "count": $count}"""
        }
        return post(
            "/api/rentings",
            user,
            """{"startTime": "${local(start)}", "endTime": "${local(end)}", "items": [$json]}""",
        )
    }

    private fun ResultActionsDsl.id(): String {
        andExpect { status { isCreated() } }
        return JsonPath.read(andReturn().response.contentAsString, "$.id")
    }

    private fun moveTo(id: String, status: RentingStatus) =
        patch("/api/admin/rentings/$id/status", manager, """{"status": "$status"}""")

    private fun expectAvailable(equipment: EquipmentEntity, start: String, end: String, count: Int) {
        get("/api/equipments?start=${local(start)}&end=${local(end)}&q=${equipment.name}").andExpect {
            status { isOk() }
            jsonPath("$.items[0].availableCount") { value(count) }
        }
    }

    /**
     * Tests: Anna requests two kinds of equipment for three and a half days.
     * Expected: 201 with the status REQUESTED, both items with their counts, and it can be cancelled. It is
     * only in the own list of Anna, not in that of the manager.
     */
    @Test
    fun `several items can be requested for several days at once`() {
        val ball = createEquipment("Focilabda", 5)
        val tent = createEquipment("Sátor", 2)

        request(anna, "2027-01-05T10:00", "2027-01-08T18:30", ball to 3, tent to 2).andExpect {
            status { isCreated() }
            jsonPath("$.status") { value("REQUESTED") }
            jsonPath("$.items[*].name") { value(exactly("Focilabda", "Sátor")) }
            jsonPath("$.items[*].count") { value(exactly(3, 2)) }
            jsonPath("$.cancellable") { value(true) }
        }
        get("/api/rentings/mine", anna).andExpect { jsonPath("$.totalElements") { value(1) } }
        get("/api/rentings/mine", manager).andExpect { jsonPath("$.totalElements") { value(0) } }
    }

    /**
     * Tests: 4 of 5 balls are requested for three days in February, then the stock is checked before, during
     * and after.
     * Expected: 5 free before, 1 during, 5 from the minute it ends. Requesting 2 in an overlapping period is
     * 409 and tells how many are free, requesting all 5 right after it succeeds.
     */
    @Test
    fun `the stock only shrinks in the rented period`() {
        val ball = createEquipment("Focilabda", 5)
        request(anna, "2027-02-10T10:00", "2027-02-12T12:00", ball to 4).id()

        expectAvailable(ball, "2027-01-05T10:00", "2027-01-05T12:00", 5)
        expectAvailable(ball, "2027-02-11T10:00", "2027-02-11T12:00", 1)
        expectAvailable(ball, "2027-02-12T12:00", "2027-02-12T14:00", 5)

        request(anna, "2027-02-12T11:30", "2027-02-12T14:00", ball to 2).andExpect {
            status { isConflict() }
            jsonPath("$.detail") { value(containsString("Focilabda (szabad: 1 db)")) }
        }
        request(anna, "2027-02-12T12:00", "2027-02-12T14:00", ball to 5).id()
    }

    /**
     * Tests: Requests for today (by a user and by a manager), reversed, not on a half hour, without items,
     * with 0 pieces, with the same item twice, and for archived equipment.
     * Expected: 404 for the archived equipment, 400 for all the others.
     */
    @Test
    fun `invalid requests are refused`() {
        val ball = createEquipment("Focilabda", 5)
        val archived = createEquipment("Régi").also { it.archived = true; equipmentRepository.save(it) }

        fun expectStatus(expected: HttpStatus, result: ResultActionsDsl) =
            assertEquals(expected.value(), result.andReturn().response.status)

        val bad = HttpStatus.BAD_REQUEST
        expectStatus(bad, request(anna, "2027-01-04T18:00", "2027-01-04T20:00", ball to 1)) // today
        expectStatus(bad, request(manager, "2027-01-04T18:00", "2027-01-04T20:00", ball to 1)) // managers, too
        expectStatus(bad, request(anna, "2027-01-05T12:00", "2027-01-05T10:00", ball to 1))
        expectStatus(bad, request(anna, "2027-01-05T10:10", "2027-01-05T12:00", ball to 1))
        expectStatus(bad, request(anna, "2027-01-05T10:00", "2027-01-05T12:00"))
        expectStatus(bad, request(anna, "2027-01-05T10:00", "2027-01-05T12:00", ball to 0))
        expectStatus(bad, request(anna, "2027-01-05T10:00", "2027-01-05T12:00", ball to 1, ball to 1))
        expectStatus(HttpStatus.NOT_FOUND, request(anna, "2027-01-05T10:00", "2027-01-05T12:00", archived to 1))
    }

    /**
     * Tests: A request that also contains another user and the status ACCEPTED.
     * Expected: The extra fields are ignored: the renting belongs to the sender and is only REQUESTED.
     */
    @Test
    fun `nobody can request in the name of somebody else`() {
        val ball = createEquipment()
        val json = """{"startTime": "${local("2027-01-05T10:00")}", "endTime": "${local("2027-01-05T12:00")}",
            "creatingUserId": "${manager.id}", "status": "ACCEPTED",
            "items": [{"equipmentId": "${ball.id}", "count": 1}]}"""
        post("/api/rentings", anna, json).andExpect {
            status { isCreated() }
            jsonPath("$.status") { value("REQUESTED") }
        }

        get("/api/rentings/mine", anna).andExpect { jsonPath("$.totalElements") { value(1) } }
        get("/api/rentings/mine", manager).andExpect { jsonPath("$.totalElements") { value(0) } }
        get("/api/admin/rentings?status=ACCEPTED", manager).andExpect { jsonPath("$.totalElements") { value(0) } }
    }

    /**
     * Tests: The whole life of a renting, with forbidden steps tried in between.
     * Expected: The allowed steps succeed and tell the next ones. Hand over and return store the manager, the
     * hand over also its time. Skipping the acceptance, cancelling after the hand over and reopening a
     * returned one are 409, an unknown id is 404. The balls are free again after the return, and the log has
     * 4 entries.
     */
    @Test
    fun `a renting goes through request, acceptance, hand over and return`() {
        val ball = createEquipment("Focilabda", 5)
        val id = request(anna, "2027-01-05T10:00", "2027-01-05T12:00", ball to 5).id()

        moveTo(id, RentingStatus.ISSUED).andExpect { status { isConflict() } }
        moveTo(id, RentingStatus.ACCEPTED).andExpect {
            status { isOk() }
            jsonPath("$.nextSteps") { value(exactly("ISSUED", "CANCELLED")) }
        }
        moveTo(id, RentingStatus.ISSUED).andExpect {
            jsonPath("$.issuedBy.displayName") { value("Lili") }
            jsonPath("$.issuedAt") { value(clock.now.toString()) }
        }
        post("/api/rentings/$id/cancel", anna).andExpect { status { isConflict() } }
        expectAvailable(ball, "2027-01-05T10:00", "2027-01-05T12:00", 0)

        moveTo(id, RentingStatus.RETURNED).andExpect {
            jsonPath("$.returnedBy.displayName") { value("Lili") }
            jsonPath("$.nextSteps") { value(exactly<String>()) }
        }
        expectAvailable(ball, "2027-01-05T10:00", "2027-01-05T12:00", 5)
        moveTo(id, RentingStatus.ACCEPTED).andExpect { status { isConflict() } }
        moveTo(UUID.randomUUID().toString(), RentingStatus.ACCEPTED).andExpect { status { isNotFound() } }
        assertEquals(4, eventMessages().size)
    }

    /**
     * Tests: The only ball is requested and rejected, then requested, accepted and cancelled by its user.
     * Somebody else tries to cancel it, too.
     * Expected: After the rejection it can be requested again. The other user gets 404, the owner 200 and
     * CANCELLED, and the ball is free at the end.
     */
    @Test
    fun `rejecting and cancelling release the stock`() {
        val ball = createEquipment("Focilabda", 1)
        val rejected = request(anna, "2027-01-05T10:00", "2027-01-05T12:00", ball to 1).id()
        moveTo(rejected, RentingStatus.REJECTED).andExpect { status { isOk() } }

        val cancelled = request(anna, "2027-01-05T10:00", "2027-01-05T12:00", ball to 1).id()
        moveTo(cancelled, RentingStatus.ACCEPTED).andExpect { status { isOk() } }
        post("/api/rentings/$cancelled/cancel", createUser("Béla")).andExpect { status { isNotFound() } }
        post("/api/rentings/$cancelled/cancel", anna).andExpect {
            status { isOk() }
            jsonPath("$.status") { value("CANCELLED") }
        }
        expectAvailable(ball, "2027-01-05T10:00", "2027-01-05T12:00", 1)
    }

    /**
     * Tests: A manager cancels a renting that is only requested, one that is accepted, and one that is handed
     * over.
     * Expected: Only the accepted one can be cancelled, which releases the ball and is logged. The other two
     * are 409.
     */
    @Test
    fun `managers can cancel an accepted renting, but not one that was handed over`() {
        val ball = createEquipment("Focilabda", 1)
        val id = request(anna, "2027-01-05T10:00", "2027-01-05T12:00", ball to 1).id()
        moveTo(id, RentingStatus.CANCELLED).andExpect { status { isConflict() } } // a request is rejected instead
        moveTo(id, RentingStatus.ACCEPTED).andExpect { status { isOk() } }
        moveTo(id, RentingStatus.CANCELLED).andExpect {
            status { isOk() }
            jsonPath("$.renting.status") { value("CANCELLED") }
            jsonPath("$.nextSteps") { value(exactly<String>()) }
        }
        expectAvailable(ball, "2027-01-05T10:00", "2027-01-05T12:00", 1)
        assertEquals(1, eventMessages().count { "elfogadva -> visszavonva" in it })

        val issued = request(anna, "2027-01-05T10:00", "2027-01-05T12:00", ball to 1).id()
        moveTo(issued, RentingStatus.ACCEPTED)
        moveTo(issued, RentingStatus.ISSUED).andExpect { status { isOk() } }
        moveTo(issued, RentingStatus.CANCELLED).andExpect { status { isConflict() } }
    }

    /**
     * Tests: 2 of 3 balls are not brought back in time. The stock of a much later day is checked before the
     * deadline, after it, and after the return.
     * Expected: 3 free before the deadline, only 1 while they are overdue, 3 again after the return. The user
     * sees the renting as overdue.
     */
    @Test
    fun `items that were not returned stay reserved`() {
        val ball = createEquipment("Focilabda", 3)
        val id = request(anna, "2027-01-05T10:00", "2027-01-05T12:00", ball to 2).id()
        moveTo(id, RentingStatus.ACCEPTED)
        moveTo(id, RentingStatus.ISSUED)
        expectAvailable(ball, "2027-01-20T10:00", "2027-01-20T12:00", 3)

        clock.now = local("2027-01-06T09:00")
        expectAvailable(ball, "2027-01-20T10:00", "2027-01-20T12:00", 1)
        get("/api/rentings/mine", anna).andExpect { jsonPath("$.items[0].overdue") { value(true) } }

        moveTo(id, RentingStatus.RETURNED)
        expectAvailable(ball, "2027-01-20T10:00", "2027-01-20T12:00", 3)
    }

    /**
     * Tests: The list of all rentings without a filter, by one or two statuses, and by a part of the e-mail
     * address.
     * Expected: The names of the users who match, the latest renting first. A status without rentings gives
     * an empty list.
     */
    @Test
    fun `managers see who rents, and can filter`() {
        val ball = createEquipment("Focilabda", 5)
        val annas = request(anna, "2027-01-05T10:00", "2027-01-05T12:00", ball to 1).id()
        request(createUser("Béla"), "2027-01-06T10:00", "2027-01-06T12:00", ball to 1).id()
        moveTo(annas, RentingStatus.ACCEPTED)

        fun users(query: String, vararg names: String) = get("/api/admin/rentings?$query", manager).andExpect {
            status { isOk() }
            jsonPath("$.items[*].user.displayName") { value(exactly(*names)) }
        }
        users("", "Béla", "Anna")
        users("status=ACCEPTED", "Anna")
        users("status=ACCEPTED,REQUESTED", "Béla", "Anna")
        users("status=RETURNED")
        users("q=ANNA@", "Anna")
    }

    /**
     * Tests: The availability of two items of a cart, one of which has been archived since. 2 of the 5 balls
     * are reserved by then.
     * Expected: Only the existing item is returned, with 3 free pieces.
     */
    @Test
    fun `the cart can be checked again`() {
        val ball = createEquipment("Focilabda", 5)
        val gone = createEquipment("Régi").also { it.archived = true; equipmentRepository.save(it) }
        request(anna, "2027-01-05T10:00", "2027-01-05T12:00", ball to 2).id()

        val period = "start=${local("2027-01-05T11:00")}&end=${local("2027-01-05T13:00")}"
        get("/api/rentings/availability?equipmentIds=${ball.id},${gone.id}&$period", anna).andExpect {
            status { isOk() }
            jsonPath("$.length()") { value(1) }
            jsonPath("$[0].availableCount") { value(3) }
        }
    }

    /**
     * Tests: Four managers accept the same request at the same moment.
     * Expected: Exactly one succeeds, and the acceptance is logged only once (next to the request itself).
     */
    @Test
    fun `only one of several simultaneous decisions counts`() {
        val id = request(anna, "2027-01-05T10:00", "2027-01-05T12:00", createEquipment() to 1).id()
        val managers = (1..4).map { createUser("Manager $it", UserRole.EQUIPMENT_RENTER) }

        val results = simultaneously(managers) {
            managementService.updateStatus(UUID.fromString(id), RentingStatus.ACCEPTED)
        }

        assertEquals(1, results.count { it.isSuccess })
        assertEquals(2, eventMessages().size)
    }

    /**
     * Tests: Six users request one ball each at the same moment, but there are only two.
     * Expected: Exactly two succeed, the other four get 409.
     */
    @Test
    fun `the last piece cannot be given to two people`() {
        val ball = createEquipment("Focilabda", 2)
        val dto = CreateRentingDto(
            local("2027-01-05T10:00"),
            local("2027-01-05T12:00"),
            listOf(CreateRentingItemDto(ball.id, 1)),
        )

        val results = simultaneously((1..6).map { createUser("User $it") }) { rentingService.create(dto) }

        assertEquals(2, results.count { it.isSuccess })
        assertEquals(
            List(4) { HttpStatus.CONFLICT },
            results.mapNotNull { (it.exceptionOrNull() as? ResponseStatusException)?.statusCode },
        )
    }
}
