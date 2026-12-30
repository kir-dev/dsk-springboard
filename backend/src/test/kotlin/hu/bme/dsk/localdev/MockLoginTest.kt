package hu.bme.dsk.localdev

import hu.bme.dsk.support.IntegrationTest
import org.junit.jupiter.api.BeforeEach
import org.junit.jupiter.api.Test
import org.springframework.beans.factory.annotation.Autowired
import org.springframework.boot.DefaultApplicationArguments
import org.springframework.http.MediaType
import org.springframework.mock.web.MockHttpSession
import org.springframework.test.context.ActiveProfiles
import org.springframework.test.web.servlet.get
import org.springframework.test.web.servlet.post
import kotlin.test.assertEquals
import kotlin.test.assertNotEquals

/** The login without AuthSCH and Google, which only exists in local development. */
@ActiveProfiles("dev")
class MockLoginTest : IntegrationTest() {

    @Autowired private lateinit var seeder: SampleDataSeeder

    @BeforeEach
    fun seed() = seeder.run(DefaultApplicationArguments())

    /**
     * Tests: The mock login with each of the test users.
     * Expected: Everybody gets a new session id and the right name and provider. Only the admin can open the
     * list of users, and no new user is created.
     */
    @Test
    fun `every test user can log in and has the expected roles`() {
        get("/api/auth/options").andExpect { jsonPath("$.mockLogin") { value(true) } }

        for (user in MockUser.entries) {
            val session = MockHttpSession()
            val oldId = session.id
            mockMvc.post("/api/auth/mock") {
                this.session = session
                withCsrf()
                contentType = MediaType.APPLICATION_JSON
                content = """{"key": "$user"}"""
            }.andExpect { status { isNoContent() } }

            assertNotEquals(oldId, session.id)
            mockMvc.get("/api/users/me") { this.session = session }.andExpect {
                status { isOk() }
                jsonPath("$.displayName") { value(user.displayName) }
                jsonPath("$.provider") { value(user.provider.name) }
            }
            mockMvc.get("/api/admin/users") { this.session = session }.andExpect {
                status { if (user == MockUser.ADMIN) isOk() else isForbidden() }
            }
        }
        assertEquals(MockUser.entries.size.toLong(), userRepository.count())
    }
}
