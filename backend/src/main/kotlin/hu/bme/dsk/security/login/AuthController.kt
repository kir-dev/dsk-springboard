package hu.bme.dsk.security.login

import hu.bme.dsk.features.users.LoginProvider
import io.swagger.v3.oas.annotations.Operation
import io.swagger.v3.oas.annotations.Parameter
import io.swagger.v3.oas.annotations.tags.Tag
import jakarta.servlet.http.HttpServletRequest
import jakarta.servlet.http.HttpServletResponse
import org.springframework.core.env.Environment
import org.springframework.core.env.Profiles
import org.springframework.http.HttpStatus
import org.springframework.security.core.context.SecurityContextHolder
import org.springframework.security.web.authentication.logout.SecurityContextLogoutHandler
import org.springframework.security.web.csrf.CsrfToken
import org.springframework.web.bind.annotation.GetMapping
import org.springframework.web.bind.annotation.PostMapping
import org.springframework.web.bind.annotation.RequestMapping
import org.springframework.web.bind.annotation.ResponseStatus
import org.springframework.web.bind.annotation.RestController

data class LoginOptionDto(
    val provider: LoginProvider,
    /** The browser has to navigate here to start the login. */
    val url: String,
)

data class LoginOptionsDto(
    /** True in local development, where the login page offers test users. */
    val mockLogin: Boolean,
    val providers: List<LoginOptionDto>,
)

@RestController
@Tag(name = "Authentication")
@RequestMapping("/api/auth")
class AuthController(private val loginProviders: LoginProviders, environment: Environment) {

    private val mockLogin = environment.acceptsProfiles(Profiles.of("dev"))

    @GetMapping("/options")
    @Operation(summary = "Available ways to log in")
    fun getLoginOptions() = LoginOptionsDto(
        mockLogin = mockLogin,
        providers = loginProviders.registrations.map {
            LoginOptionDto(
                provider = LoginProvider.valueOf(it.registrationId.uppercase()),
                url = "/oauth2/authorization/${it.registrationId}",
            )
        },
    )

    @GetMapping("/csrf")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Operation(summary = "Sets the XSRF-TOKEN cookie; call it before a modifying request if the cookie is missing")
    fun csrf(@Parameter(hidden = true) token: CsrfToken) {
        // The token is created, and its cookie is written, only when somebody reads it.
        token.token
    }

    @PostMapping("/logout")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Operation(summary = "End the session")
    fun logout(request: HttpServletRequest, response: HttpServletResponse) {
        SecurityContextLogoutHandler().logout(request, response, SecurityContextHolder.getContext().authentication)
    }
}
