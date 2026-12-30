package hu.bme.dsk.security.login

import hu.bme.dsk.features.users.LoginProvider
import hu.bme.dsk.security.oidcUser
import hu.bme.dsk.security.sessionOf
import hu.bme.dsk.support.IntegrationTest
import org.hamcrest.Matchers.containsString
import org.hamcrest.Matchers.startsWith
import org.junit.jupiter.api.Test
import org.springframework.beans.factory.annotation.Autowired
import org.springframework.test.web.servlet.get
import kotlin.test.assertEquals
import kotlin.test.assertNotEquals
import kotlin.test.assertNull

/** How somebody logs in with AuthSCH or Google, and which user that creates or updates. */
class LoginIntegrationTest : IntegrationTest() {

    @Autowired private lateinit var oidcLoginService: OidcLoginService

    /**
     * Tests: The login options when only AuthSCH is configured.
     * Expected: AuthSCH is listed with its address. Google and the mock login are missing.
     */
    @Test
    fun `offers only the configured providers`() {
        get("/api/auth/options").andExpect {
            status { isOk() }
            jsonPath("$.mockLogin") { value(false) }
            jsonPath("$.providers.length()") { value(1) }
            jsonPath("$.providers[0].provider") { value("AUTHSCH") }
            jsonPath("$.providers[0].url") { value("/oauth2/authorization/authsch") }
        }
    }

    /**
     * Tests: Opening the address behind the AuthSCH login button.
     * Expected: A redirect to auth.sch.bme.hu that asks for the name and the e-mail address.
     */
    @Test
    fun `starts the AuthSCH login`() {
        mockMvc.get("/oauth2/authorization/authsch").andExpect {
            status { is3xxRedirection() }
            header { string("Location", startsWith("https://auth.sch.bme.hu/site/login?response_type=code")) }
            header { string("Location", containsString("scope=openid%20profile%20email")) }
        }
    }

    /**
     * Tests: AuthSCH sends the user back with a state that we never issued.
     * Expected: A redirect to the login page of the frontend with error=failed.
     */
    @Test
    fun `a failed login returns to the login page`() {
        mockMvc.get("/login/oauth2/code/authsch?code=x&state=unknown").andExpect {
            status { is3xxRedirection() }
            header { string("Location", "http://localhost:5173/login?error=failed") }
        }
    }

    /**
     * Tests: The same person logs in twice, the second time with a new name and e-mail address.
     * Expected: There is one user with the new data, whose only role is MEMBER.
     */
    @Test
    fun `the first login creates a member, later ones update it`() {
        val first = oidcLoginService.login(AUTHSCH, oidcUser("anna-1"))
        val second = oidcLoginService.login(AUTHSCH, oidcUser("anna-1", name = "Nagy Anna", email = "new@example.com"))

        assertEquals(first.userId, second.userId)
        val user = userRepository.findAll().single()
        assertEquals("Nagy Anna", user.displayName)
        assertEquals("new@example.com", user.email)
        assertEquals(LoginProvider.AUTHSCH, user.provider)

        mockMvc.get("/api/users/me") { session = sessionOf(second) }.andExpect {
            status { isOk() }
            jsonPath("$.displayName") { value("Nagy Anna") }
            jsonPath("$.roles.length()") { value(1) }
            jsonPath("$.roles[0]") { value("MEMBER") }
        }
    }

    /**
     * Tests: Four logins of the same person at the same moment.
     * Expected: All four succeed with the same user.
     */
    @Test
    fun `a double click on the login button is not an error`() {
        val user = createUser("Anna")
        val results = simultaneously(List(4) { user }) { oidcLoginService.login(AUTHSCH, oidcUser(user.authId!!)) }
        assertEquals(List(4) { user.id }, results.map { it.getOrThrow().userId })
    }

    /**
     * Tests: A login at AuthSCH and one at Google with the same external id.
     * Expected: Two separate users, each with the right provider.
     */
    @Test
    fun `the same id at AuthSCH and Google means two users`() {
        val authsch = oidcLoginService.login(AUTHSCH, oidcUser("same"))
        val google = oidcLoginService.login(GOOGLE, oidcUser("same"))

        assertNotEquals(authsch.userId, google.userId)
        assertEquals(LoginProvider.GOOGLE, userRepository.findAll().single { it.id == google.userId }.provider)
    }

    /**
     * Tests: A login without a name and an e-mail address.
     * Expected: The user is created as "Ismeretlen", without an e-mail address.
     */
    @Test
    fun `missing profile data does not prevent the login`() {
        oidcLoginService.login(AUTHSCH, oidcUser("nameless", name = null, email = null))

        val user = userRepository.findAll().single()
        assertEquals("Ismeretlen", user.displayName)
        assertNull(user.email)
    }

    /**
     * Tests: The login of a person whose id is listed in the setting of the first admins.
     * Expected: The admin area opens at once, and both the role and the login are logged.
     */
    @Test
    fun `configured ids become admins`() {
        val principal = oidcLoginService.login(AUTHSCH, oidcUser("bootstrap-admin"))

        mockMvc.get("/api/admin/users") { session = sessionOf(principal) }.andExpect { status { isOk() } }
        assertEquals(listOf("Admin jog a beállítások alapján", "Belépés (AuthSCH)"), eventMessages())
    }
}
