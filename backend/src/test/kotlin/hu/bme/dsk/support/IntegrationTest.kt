package hu.bme.dsk.support

import hu.bme.dsk.features.equipment.EquipmentEntity
import hu.bme.dsk.features.equipment.EquipmentRepository
import hu.bme.dsk.features.equipment.SportEntity
import hu.bme.dsk.features.equipment.SportRepository
import hu.bme.dsk.features.users.UserEntity
import hu.bme.dsk.features.users.UserRepository
import hu.bme.dsk.features.users.UserRole
import hu.bme.dsk.security.access.authenticationOf
import jakarta.servlet.http.Cookie
import org.junit.jupiter.api.BeforeEach
import org.springframework.beans.factory.annotation.Autowired
import org.springframework.boot.test.context.SpringBootTest
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc
import org.springframework.context.annotation.Import
import org.springframework.http.HttpMethod
import org.springframework.http.MediaType
import org.springframework.jdbc.core.JdbcTemplate
import org.springframework.security.core.context.SecurityContextHolder
import org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.authentication
import org.springframework.test.context.DynamicPropertyRegistry
import org.springframework.test.context.DynamicPropertySource
import org.springframework.test.web.servlet.MockHttpServletRequestDsl
import org.springframework.test.web.servlet.MockMvc
import org.springframework.test.web.servlet.ResultActionsDsl
import org.springframework.test.web.servlet.request
import java.nio.file.Files
import java.util.concurrent.Callable
import java.util.concurrent.Executors

/** Starts the whole application on an empty database, with the clock stopped at [NOW]. */
@SpringBootTest
@AutoConfigureMockMvc
@Import(TestClockConfig::class)
abstract class IntegrationTest {

    @Autowired lateinit var mockMvc: MockMvc

    @Autowired lateinit var clock: TestClock

    @Autowired lateinit var jdbc: JdbcTemplate

    @Autowired lateinit var userRepository: UserRepository

    @Autowired lateinit var sportRepository: SportRepository

    @Autowired lateinit var equipmentRepository: EquipmentRepository

    @BeforeEach
    fun reset() {
        clock.now = NOW
        SecurityContextHolder.clearContext()
        jdbc.execute(
            """
            TRUNCATE users, user_roles, articles, faqs, sports, equipments, rentings, renting_items,
                gym_reservations, audit_log
            """,
        )
    }

    fun createUser(name: String = "Teszt Elek", vararg roles: UserRole): UserEntity = userRepository.save(
        UserEntity(
            displayName = name,
            email = "${name.substringBefore(' ').lowercase()}@example.com",
            authId = "authsch-$name",
            grantedRoles = roles.toSet(),
            createdAt = NOW,
        ),
    )

    fun createEquipment(
        name: String = "Focilabda",
        count: Int = 3,
        sport: SportEntity = sportRepository.save(SportEntity("Sport: $name")),
    ): EquipmentEntity = equipmentRepository.save(EquipmentEntity(sport, name, "", count))

    /**
     * Sends the same cookie and header as a browser. The csrf() helper of Spring is avoided, because it replaces the
     * token storage of the application for all later tests.
     */
    fun MockHttpServletRequestDsl.withCsrf() {
        cookie(Cookie("XSRF-TOKEN", "test-token"))
        header("X-XSRF-TOKEN", "test-token")
    }

    /** Sends a request with a valid CSRF token, as the given user or as a guest. */
    fun call(method: HttpMethod, url: String, user: UserEntity? = null, json: String? = null): ResultActionsDsl =
        mockMvc.request(method, url) {
            withCsrf()
            if (user != null) with(authentication(authenticationOf(user)))
            if (json != null) {
                contentType = MediaType.APPLICATION_JSON
                content = json
            }
        }

    fun get(url: String, user: UserEntity? = null) = call(HttpMethod.GET, url, user)

    fun post(url: String, user: UserEntity? = null, json: String? = null) = call(HttpMethod.POST, url, user, json)

    fun put(url: String, user: UserEntity? = null, json: String? = null) = call(HttpMethod.PUT, url, user, json)

    fun patch(url: String, user: UserEntity? = null, json: String? = null) = call(HttpMethod.PATCH, url, user, json)

    fun delete(url: String, user: UserEntity? = null) = call(HttpMethod.DELETE, url, user)

    /** Runs [action] for every user at the same moment, and returns the results. */
    fun <T> simultaneously(users: List<UserEntity>, action: () -> T): List<Result<T>> =
        Executors.newFixedThreadPool(users.size).use { pool ->
            pool.invokeAll(
                users.map { user ->
                    Callable {
                        SecurityContextHolder.getContext().authentication = authenticationOf(user)
                        try {
                            runCatching(action)
                        } finally {
                            SecurityContextHolder.clearContext()
                        }
                    }
                },
            ).map { it.get() }
        }

    fun eventMessages(): List<String> =
        jdbc.queryForList("SELECT message FROM audit_log ORDER BY created_at, message", String::class.java).filterNotNull()

    companion object {
        @JvmStatic
        @DynamicPropertySource
        fun properties(registry: DynamicPropertyRegistry) {
            TestDatabase.register(registry)
            registry.add("dsk.upload-dir") { Files.createTempDirectory("dsk-uploads").toString() }
            registry.add("dsk.admin-ids") { "bootstrap-admin" }
            // The tests must not depend on the .env file of the developer.
            registry.add("dsk.frontend-url") { "http://localhost:5173" }
            registry.add("dsk.auth.google.client-id") { "" }
        }
    }
}
