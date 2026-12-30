package hu.bme.dsk.localdev

import hu.bme.dsk.features.users.LoginProvider
import hu.bme.dsk.features.users.UserRole
import hu.bme.dsk.security.access.authenticationOf
import hu.bme.dsk.security.login.LoginService
import io.swagger.v3.oas.annotations.Operation
import io.swagger.v3.oas.annotations.tags.Tag
import jakarta.servlet.http.HttpServletRequest
import jakarta.servlet.http.HttpServletResponse
import org.springframework.context.annotation.Profile
import org.springframework.http.HttpStatus
import org.springframework.security.core.context.SecurityContextHolder
import org.springframework.security.web.context.HttpSessionSecurityContextRepository
import org.springframework.transaction.annotation.Transactional
import org.springframework.web.bind.annotation.GetMapping
import org.springframework.web.bind.annotation.PostMapping
import org.springframework.web.bind.annotation.RequestBody
import org.springframework.web.bind.annotation.RequestMapping
import org.springframework.web.bind.annotation.ResponseStatus
import org.springframework.web.bind.annotation.RestController

data class MockUserDto(
    val key: MockUser,
    val provider: LoginProvider,
    val displayName: String,
    val roles: Set<UserRole>,
)

data class MockLoginDto(val key: MockUser)

/**
 * Logs in without a password as one of the test users. After this point the session is the same as after a real login.
 *
 * Must never exist outside local development, AccessTest watches over that.
 */
@Profile("dev")
@RestController
@Tag(name = "Mock login")
@RequestMapping("/api/auth/mock")
class MockLoginController(private val loginService: LoginService) {

    private val securityContextRepository = HttpSessionSecurityContextRepository()

    @GetMapping
    @Operation(summary = "The test users to choose from")
    fun getMockUsers(): List<MockUserDto> = MockUser.entries.map {
        MockUserDto(it, it.provider, it.displayName, it.roles)
    }

    @PostMapping
    @Transactional
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Operation(summary = "Log in as a test user")
    fun login(@RequestBody dto: MockLoginDto, request: HttpServletRequest, response: HttpServletResponse) {
        val context = SecurityContextHolder.createEmptyContext()
        context.authentication = authenticationOf(loginService.login(dto.key.profile))

        // Like a real login: the session gets a new id, so one planted before the login is useless.
        if (request.getSession(false) != null) request.changeSessionId()
        SecurityContextHolder.setContext(context)
        securityContextRepository.saveContext(context, request, response)
    }
}
