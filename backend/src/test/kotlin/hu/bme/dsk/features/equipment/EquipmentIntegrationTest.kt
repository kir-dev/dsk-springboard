package hu.bme.dsk.features.equipment

import com.jayway.jsonpath.JsonPath
import hu.bme.dsk.features.users.UserRole
import hu.bme.dsk.support.IntegrationTest
import hu.bme.dsk.support.exactly
import hu.bme.dsk.support.local
import org.hamcrest.Matchers.containsString
import org.junit.jupiter.api.Test

class EquipmentIntegrationTest : IntegrationTest() {

    private val manager by lazy { createUser("Lili", UserRole.EQUIPMENT_RENTER) }

    /**
     * Tests: The public list with sorting, search, sport filter and paging. One item is archived.
     * Expected: Only the matching items in the right order, never the archived one, and a % sign is searched
     * literally. By default 12 per page, without free counts, because no period was given.
     */
    @Test
    fun `guests can search, filter and sort the equipment`() {
        val football = sportRepository.save(SportEntity("Labdarúgás"))
        val hiking = sportRepository.save(SportEntity("Túrázás"))
        createEquipment("Focilabda", sport = football)
        createEquipment("Focikapu", sport = football)
        createEquipment("Sátor", sport = hiking)
        createEquipment("Régi labda", sport = football).also { it.archived = true; equipmentRepository.save(it) }

        fun names(query: String, vararg names: String) = get("/api/equipments?$query").andExpect {
            status { isOk() }
            jsonPath("$.items[*].name") { value(exactly(*names)) }
        }
        names("", "Focikapu", "Focilabda", "Sátor")
        names("sort=NAME_DESC", "Sátor", "Focilabda", "Focikapu")
        names("q=LABDA", "Focilabda")
        names("q=%25")
        names("sportId=${hiking.id}", "Sátor")
        names("sportId=${hiking.id}&q=foci")
        names("size=2&page=1", "Sátor")
        get("/api/equipments").andExpect {
            jsonPath("$.size") { value(12) }
            jsonPath("$.items[0].availableCount") { value(null) }
            jsonPath("$.items[0].sport.name") { value("Labdarúgás") }
        }
    }

    /**
     * Tests: The list with a start but no end, and with an end before the start.
     * Expected: 400 for both.
     */
    @Test
    fun `half a period is refused`() {
        get("/api/equipments?start=2027-01-05T09:00:00Z").andExpect { status { isBadRequest() } }
        get("/api/equipments?start=2027-01-05T09:00:00Z&end=2027-01-05T08:00:00Z")
            .andExpect { status { isBadRequest() } }
    }

    /**
     * Tests: Creating, changing and deleting sports and equipment.
     * Expected: A sport with an existing name is 409, even in lower case, and an empty name is 400. A sport
     * with equipment cannot be deleted (409). Deleted equipment is 404, after which the sport can be deleted
     * and its name used again.
     */
    @Test
    fun `managers maintain sports and equipment`() {
        post("/api/sports", manager, """{"name": "Tenisz"}""").andExpect { status { isCreated() } }
        post("/api/sports", manager, """{"name": "tenisz"}""").andExpect { status { isConflict() } }
        post("/api/sports", manager, """{"name": ""}""").andExpect { status { isBadRequest() } }
        val sport = sportRepository.findAll().single()

        val created = post(
            "/api/equipments",
            manager,
            """{"name": "Ütő", "description": "Jó", "count": 2, "sportId": "${sport.id}"}""",
        ).andExpect { status { isCreated() } }.andReturn().response.contentAsString
        val id = JsonPath.read<String>(created, "$.id")

        delete("/api/sports/${sport.id}", manager).andExpect { status { isConflict() } }
        put("/api/equipments/$id", manager, """{"name": "Teniszütő", "description": "", "count": 5, "sportId": "${sport.id}"}""")
            .andExpect {
                status { isOk() }
                jsonPath("$.name") { value("Teniszütő") }
                jsonPath("$.count") { value(5) }
            }
        delete("/api/equipments/$id", manager).andExpect { status { isNoContent() } }
        get("/api/equipments/$id").andExpect { status { isNotFound() } }

        // Only archived equipment is left, so the sport can go, and its name becomes free again.
        delete("/api/sports/${sport.id}", manager).andExpect { status { isNoContent() } }
        get("/api/sports").andExpect { jsonPath("$.length()") { value(0) } }
        post("/api/sports", manager, """{"name": "Tenisz"}""").andExpect { status { isCreated() } }
    }

    /**
     * Tests: New equipment with the count -1.
     * Expected: 400 with a Hungarian message at the count field.
     */
    @Test
    fun `a negative count is a validation error`() {
        val sport = sportRepository.save(SportEntity("Tenisz"))
        post("/api/equipments", manager, """{"name": "Ütő", "description": "", "count": -1, "sportId": "${sport.id}"}""").andExpect {
            status { isBadRequest() }
            jsonPath("$.fieldErrors.count") { value("A darabszám nem lehet negatív.") }
        }
    }

    /**
     * Tests: 3 of 5 balls are requested. The count is set to 2, then to 3, and the ball is deleted before and
     * after the period.
     * Expected: 2 is 409 and tells the reserved count, 3 is fine. Deleting is 409 before the period and 204
     * when it is over.
     */
    @Test
    fun `equipment of live rentings cannot be deleted or reduced below the reserved count`() {
        val ball = createEquipment("Focilabda", count = 5)
        val body = """{"startTime": "${local("2027-01-06T10:00")}", "endTime": "${local("2027-01-06T12:00")}",
            "items": [{"equipmentId": "${ball.id}", "count": 3}]}"""
        post("/api/rentings", createUser("Anna"), body).andExpect { status { isCreated() } }

        fun save(count: Int) = put(
            "/api/equipments/${ball.id}",
            manager,
            """{"name": "Focilabda", "description": "", "count": $count, "sportId": "${ball.sport.id}"}""",
        )
        save(2).andExpect {
            status { isConflict() }
            jsonPath("$.detail") { value(containsString("3 db")) }
        }
        save(3).andExpect { status { isOk() } }
        delete("/api/equipments/${ball.id}", manager).andExpect { status { isConflict() } }

        clock.now = local("2027-01-07T10:00")
        delete("/api/equipments/${ball.id}", manager).andExpect { status { isNoContent() } }
    }
}
