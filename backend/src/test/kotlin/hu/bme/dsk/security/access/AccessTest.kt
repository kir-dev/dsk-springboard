package hu.bme.dsk.security.access

import hu.bme.dsk.features.users.UserEntity
import hu.bme.dsk.features.users.UserRole
import hu.bme.dsk.features.users.UserRole.ADMIN
import hu.bme.dsk.features.users.UserRole.BLOGGER
import hu.bme.dsk.features.users.UserRole.EQUIPMENT_RENTER
import hu.bme.dsk.features.users.UserRole.GYM_RENTER
import hu.bme.dsk.features.users.UserRole.USER
import hu.bme.dsk.support.IntegrationTest
import org.junit.jupiter.api.Test
import org.springframework.beans.factory.annotation.Autowired
import org.springframework.beans.factory.annotation.Qualifier
import org.springframework.http.HttpMethod
import org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.authentication
import org.springframework.test.web.servlet.multipart
import org.springframework.web.servlet.mvc.method.annotation.RequestMappingHandlerMapping
import java.util.UUID
import kotlin.test.assertEquals

/**
 * The permission table of the application. Every endpoint has to be listed here, a new one without an entry makes
 * the test fail.
 */
class AccessTest : IntegrationTest() {

    @Autowired
    @Qualifier("requestMappingHandlerMapping")
    private lateinit var mappings: RequestMappingHandlerMapping

    /** Null means that no login is needed. */
    private val requiredRoles: Map<String, UserRole?> = mapOf(
        "GET /api/auth/options" to null,
        "GET /api/auth/csrf" to null,
        "POST /api/auth/logout" to null,
        "GET /api/news" to null,
        "GET /api/news/{articleId}" to null,
        "GET /api/faq" to null,
        "GET /api/sports" to null,
        "GET /api/equipments" to null,
        "GET /api/equipments/{equipmentId}" to null,
        "GET /api/images/{name}" to null,
        "GET /api/gym-reservations/calendar" to null,

        "GET /api/users/me" to USER,
        "POST /api/rentings" to USER,
        "GET /api/rentings/mine" to USER,
        "GET /api/rentings/availability" to USER,
        "POST /api/rentings/{rentingId}/cancel" to USER,
        "POST /api/gym-reservations" to USER,
        "GET /api/gym-reservations/mine" to USER,
        "POST /api/gym-reservations/{reservationId}/cancel" to USER,

        "POST /api/sports" to EQUIPMENT_RENTER,
        "PUT /api/sports/{sportId}" to EQUIPMENT_RENTER,
        "DELETE /api/sports/{sportId}" to EQUIPMENT_RENTER,
        "POST /api/equipments" to EQUIPMENT_RENTER,
        "PUT /api/equipments/{equipmentId}" to EQUIPMENT_RENTER,
        "DELETE /api/equipments/{equipmentId}" to EQUIPMENT_RENTER,
        "PUT /api/equipments/{equipmentId}/image" to EQUIPMENT_RENTER,
        "DELETE /api/equipments/{equipmentId}/image" to EQUIPMENT_RENTER,
        "GET /api/admin/rentings" to EQUIPMENT_RENTER,
        "PATCH /api/admin/rentings/{rentingId}/status" to EQUIPMENT_RENTER,

        "GET /api/admin/gym-reservations" to GYM_RENTER,
        "PUT /api/admin/gym-reservations/{reservationId}" to GYM_RENTER,
        "POST /api/admin/gym-reservations/{reservationId}/cancel" to GYM_RENTER,

        "POST /api/news" to BLOGGER,
        "PUT /api/news/{articleId}" to BLOGGER,
        "DELETE /api/news/{articleId}" to BLOGGER,

        "POST /api/faq" to ADMIN,
        "PUT /api/faq/order" to ADMIN,
        "PUT /api/faq/{faqId}" to ADMIN,
        "DELETE /api/faq/{faqId}" to ADMIN,
        "GET /api/admin/users" to ADMIN,
        "GET /api/admin/statistics" to ADMIN,
        "PUT /api/admin/users/{userId}/roles" to ADMIN,
        "GET /api/logs" to USER,
    )

    /** The body is read before the role is checked, so even a forbidden request needs a valid one. */
    private val bodies: Map<String, String> = run {
        val id = UUID.randomUUID()
        val booking = """{"title": "Edzés", "startTime": "2027-01-05T09:00:00Z", "endTime": "2027-01-05T10:00:00Z"}"""
        mapOf(
            "/api/news" to """{"title": "Cím", "content": "Szöveg"}""",
            "/api/faq/order" to """{"ids": []}""",
            "/api/faq" to """{"question": "Kérdés", "answer": "Válasz"}""",
            "/api/sports" to """{"name": "Sport"}""",
            "/api/equipments" to """{"name": "Labda", "description": "", "count": 1, "sportId": "$id"}""",
            "/api/admin/rentings" to """{"status": "ACCEPTED"}""",
            "/api/admin/gym-reservations" to booking,
            "/api/admin/users" to """{"roles": []}""",
        )
    }

    private fun statusOf(method: String, url: String, user: UserEntity?): Int =
        if (url.endsWith("/image") && method == "PUT") {
            mockMvc.multipart(HttpMethod.PUT, url) {
                file("file", byteArrayOf(1))
                withCsrf()
                if (user != null) with(authentication(authenticationOf(user)))
            }
        } else {
            val body = bodies.entries.firstOrNull { url.startsWith(it.key) }?.value.takeIf { method != "GET" }
            call(HttpMethod.valueOf(method), url, user, body)
        }.andReturn().response.status

    /**
     * Tests: The endpoints that really exist, compared with the permission table above.
     * Expected: They are the same, so a new endpoint cannot be forgotten.
     */
    @Test
    fun `every endpoint is in the table`() {
        val endpoints = mappings.handlerMethods.keys
            .flatMap { mapping ->
                mapping.methodsCondition.methods.flatMap { method -> mapping.patternValues.map { "$method $it" } }
            }
            .filter { " /api/" in it }
        assertEquals(requiredRoles.keys.sorted(), endpoints.sorted())
    }

    /**
     * Tests: Every endpoint is called as a guest and with each of the six roles.
     * Expected: Guests get 401 wherever a login is needed. Users without the required role get 403, those
     * with it and admins get neither 401 nor 403.
     */
    @Test
    fun `every endpoint lets in exactly the planned roles`() {
        val users = UserRole.entries.associateWith { createUser("User $it", it) }

        val mistakes = requiredRoles.flatMap { (endpoint, required) ->
            val (method, pattern) = endpoint.split(" ")
            val url = pattern.replace(Regex("""\{\w+}"""), UUID.randomUUID().toString())
            // An allowed request may still fail because of the made up ids, but not with 401 or 403.
            fun status(role: UserRole?) = statusOf(method, url, role?.let(users::getValue))

            val guest = status(null)
            val guestMistake = "$endpoint guest: $guest".takeIf { (required == null) == (guest == 401) }
            val roleMistakes = UserRole.entries.mapNotNull { role ->
                val allowed = required == null || required == USER || role == required || role == ADMIN
                val status = status(role)
                val correct = if (allowed) status != 401 && status != 403 else status == 403
                "$endpoint $role: $status".takeUnless { correct }
            }
            roleMistakes + listOfNotNull(guestMistake)
        }
        assertEquals(emptyList(), mistakes)
    }

    /**
     * Tests: Addresses outside the API, the health check, and an API address that does not exist.
     * Expected: 401 for guests and even 403 for admins outside the API. The health check is open. The unknown
     * API address is 404 with a Hungarian message.
     */
    @Test
    fun `everything outside the API is closed`() {
        val admin = createUser("Admin", ADMIN)
        for (url in listOf("/", "/actuator/env", "/something")) {
            get(url).andExpect { status { isUnauthorized() } }
            get(url, admin).andExpect { status { isForbidden() } }
        }
        get("/actuator/health").andExpect { status { isOk() } }
        get("/api/missing", admin).andExpect {
            status { isNotFound() }
            jsonPath("$.detail") { value("A keresett oldal nem található.") }
        }
    }

    /**
     * Tests: The addresses that only exist in local development, called in the normal configuration.
     * Expected: All of them are 404, and no user is created.
     */
    @Test
    fun `mock login and API description do not exist without the dev profile`() {
        get("/api/auth/mock").andExpect { status { isNotFound() } }
        post("/api/auth/mock", json = """{"key": "ADMIN"}""").andExpect { status { isNotFound() } }
        get("/v3/api-docs").andExpect { status { isNotFound() } }
        assertEquals(0, userRepository.count())
    }
}
