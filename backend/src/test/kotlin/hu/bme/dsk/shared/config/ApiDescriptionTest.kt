package hu.bme.dsk.shared.config

import hu.bme.dsk.support.IntegrationTest
import org.hamcrest.Matchers.containsInAnyOrder
import org.junit.jupiter.api.Test
import org.springframework.test.context.ActiveProfiles

/** The OpenAPI description, from which the types of the frontend are generated. */
@ActiveProfiles("dev")
class ApiDescriptionTest : IntegrationTest() {

    /**
     * Tests: The required fields of an answer and of a request in the OpenAPI description.
     * Expected: Exactly the fields that are never null, so the frontend gets accurate types.
     */
    @Test
    fun `the API description tells which fields are always present`() {
        get("/v3/api-docs").andExpect {
            status { isOk() }
            jsonPath("$.components.schemas.EquipmentDto.required") {
                value(containsInAnyOrder("id", "name", "description", "sport", "count"))
            }
            jsonPath("$.components.schemas.SaveEquipmentDto.required") {
                value(containsInAnyOrder("name", "description", "count", "sportId"))
            }
        }
    }
}
