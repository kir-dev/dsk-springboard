package hu.bme.dsk.security.access

import hu.bme.dsk.features.users.UserRole
import hu.bme.dsk.security.login.AUTHSCH
import hu.bme.dsk.security.login.OidcLoginService
import hu.bme.dsk.security.oidcUser
import hu.bme.dsk.security.sessionOf
import hu.bme.dsk.support.IntegrationTest
import jakarta.servlet.http.Cookie
import org.hamcrest.Matchers.containsString
import org.junit.jupiter.api.Test
import org.springframework.beans.factory.annotation.Autowired
import org.springframework.http.MediaType
import org.springframework.test.web.servlet.get
import org.springframework.test.web.servlet.post
import java.util.UUID
import kotlin.test.assertEquals

/** What happens to requests after the login: session, current roles, CSRF protection and logout. */
class SessionIntegrationTest : IntegrationTest() {

    @Autowired private lateinit var oidcLoginService: OidcLoginService

    /**
     * Tests: A guest asks for the own profile.
     * Expected: 401 in the standard error format, with a Hungarian message.
     */
    @Test
    fun `a guest gets 401 as problem detail`() {
        get("/api/users/me").andExpect {
            status { isUnauthorized() }
            content { contentTypeCompatibleWith(MediaType.APPLICATION_PROBLEM_JSON) }
            jsonPath("$.detail") { value("Bejelentkezés szükséges.") }
        }
    }

    /**
     * Tests: A logged in user gets the role EQUIPMENT_RENTER, and then loses it.
     * Expected: In the same session the list of rentings is 403, then 200, then 403 again.
     */
    @Test
    fun `a role change works without a new login`() {
        val session = sessionOf(oidcLoginService.login(AUTHSCH, oidcUser("anna-1")))
        val user = userRepository.findAll().single()
        val admin = createUser("Admin", UserRole.ADMIN)
        fun manageRentings() = mockMvc.get("/api/admin/rentings") { this.session = session }

        manageRentings().andExpect { status { isForbidden() } }
        put("/api/admin/users/${user.id}/roles", admin, """{"roles": ["EQUIPMENT_RENTER"]}""")
            .andExpect { status { isOk() } }
        manageRentings().andExpect { status { isOk() } }
        put("/api/admin/users/${user.id}/roles", admin, """{"roles": []}""").andExpect { status { isOk() } }
        manageRentings().andExpect { status { isForbidden() } }
    }

    /**
     * Tests: A valid session whose user is not in the database.
     * Expected: 401, as if there were no login.
     */
    @Test
    fun `the session of a missing user is worthless`() {
        val session = sessionOf(DskOidcUser(UUID.randomUUID(), oidcUser("gone")))
        mockMvc.get("/api/users/me") { this.session = session }.andExpect { status { isUnauthorized() } }
    }

    /**
     * Tests: A logout without the CSRF token and one with it.
     * Expected: 403 with a Hungarian message without it. With it 204, and the session ends.
     */
    @Test
    fun `modifying requests need the CSRF token of the cookie`() {
        val session = sessionOf(oidcLoginService.login(AUTHSCH, oidcUser("anna-1")))
        val token = mockMvc.get("/api/auth/csrf").andReturn().response.getCookie("XSRF-TOKEN")!!.value

        mockMvc.post("/api/auth/logout") { this.session = session }.andExpect {
            status { isForbidden() }
            jsonPath("$.detail") { value(containsString("munkameneted")) }
        }
        mockMvc.post("/api/auth/logout") {
            this.session = session
            cookie(Cookie("XSRF-TOKEN", token))
            header("X-XSRF-TOKEN", token)
        }.andExpect { status { isNoContent() } }

        assertEquals(true, session.isInvalid)
    }
}
