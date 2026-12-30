package hu.bme.dsk.features.users

import hu.bme.dsk.support.IntegrationTest
import hu.bme.dsk.support.exactly
import org.junit.jupiter.api.Test
import kotlin.test.assertEquals

class UserManagementIntegrationTest : IntegrationTest() {

    /**
     * Tests: Names with accents and with "cs".
     * Expected: Á stands with A and Ö after O, and "Cs" follows "Cu", because it is a letter of its own.
     */
    @Test
    fun `lists every user in Hungarian alphabetical order`() {
        val admin = createUser("Zoltán", UserRole.ADMIN)
        for (name in listOf("Cukor Béla", "Csaba", "Ágnes", "Balázs", "Örs", "Olga")) createUser(name)

        get("/api/admin/users", admin).andExpect {
            status { isOk() }
            jsonPath("$.items[*].displayName") {
                value(exactly("Ágnes", "Balázs", "Cukor Béla", "Csaba", "Olga", "Örs", "Zoltán"))
            }
            jsonPath("$.items[0].roles") { value(exactly("MEMBER")) }
        }
    }

    /**
     * Tests: Searching by a part of the name, a part of the e-mail address, an underscore, and by role.
     * Expected: Upper and lower case do not matter, the underscore is searched literally, and MEMBER matches
     * everybody.
     */
    @Test
    fun `can be searched by name, email and role`() {
        val admin = createUser("Admin", UserRole.ADMIN)
        createUser("Kiss Anna", UserRole.GYM_RENTER)
        createUser("Nagy_Béla")

        fun search(query: String) = get("/api/admin/users?$query", admin).andExpect { status { isOk() } }
        search("q=ANNA").andExpect { jsonPath("$.items[*].displayName") { value(exactly("Kiss Anna")) } }
        search("q=kiss@").andExpect { jsonPath("$.items[*].displayName") { value(exactly("Kiss Anna")) } }
        search("q=_").andExpect { jsonPath("$.items[*].displayName") { value(exactly("Nagy_Béla")) } }
        search("role=GYM_RENTER").andExpect { jsonPath("$.items[*].displayName") { value(exactly("Kiss Anna")) } }
        search("role=MEMBER").andExpect { jsonPath("$.totalElements") { value(3) } }
    }

    /**
     * Tests: An admin replaces the role of a user with two others, then takes everything away.
     * Expected: The new roles replace the old ones and MEMBER always stays. Both changes are logged with the
     * readable names of the roles, the name of the admin and that of the user.
     */
    @Test
    fun `an admin can give and take away several roles`() {
        val admin = createUser("Admin", UserRole.ADMIN)
        val user = createUser("Anna", UserRole.BLOGGER)
        val url = "/api/admin/users/${user.id}/roles"

        put(url, admin, """{"roles": ["EQUIPMENT_RENTER", "GYM_RENTER"]}""").andExpect {
            status { isOk() }
            jsonPath("$.roles") { value(exactly("MEMBER", "EQUIPMENT_RENTER", "GYM_RENTER")) }
        }
        put(url, admin, """{"roles": []}""").andExpect { jsonPath("$.roles") { value(exactly("MEMBER")) } }

        assertEquals(
            listOf(
                "Jogok: tag, hír felelős -> tag, sporteszköz felelős, gym felelős",
                "Jogok: tag, sporteszköz felelős, gym felelős -> tag",
            ),
            eventMessages(),
        )
        get("/api/logs?category=USER", admin).andExpect {
            jsonPath("$.totalElements") { value(2) }
            jsonPath("$.items[0].actorName") { value("Admin") }
            jsonPath("$.items[0].affectedUserName") { value("Anna") }
        }
        get("/api/logs?category=GYM", admin).andExpect { jsonPath("$.totalElements") { value(0) } }
    }

    /**
     * Tests: An admin saves the own roles without ADMIN, then with it.
     * Expected: 400 without it, so there is always an admin left, and 200 with it.
     */
    @Test
    fun `an admin cannot give up the own admin role`() {
        val admin = createUser("Admin", UserRole.ADMIN)
        put("/api/admin/users/${admin.id}/roles", admin, """{"roles": ["BLOGGER"]}""").andExpect {
            status { isBadRequest() }
        }
        put("/api/admin/users/${admin.id}/roles", admin, """{"roles": ["BLOGGER", "ADMIN"]}""").andExpect {
            status { isOk() }
        }
    }
}
