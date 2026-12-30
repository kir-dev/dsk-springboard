package hu.bme.dsk.security.access

import hu.bme.dsk.security.login.AuthController
import hu.bme.dsk.security.login.OidcLoginService
import hu.bme.dsk.shared.config.DskProperties
import org.slf4j.LoggerFactory
import org.springframework.beans.factory.annotation.Qualifier
import org.springframework.context.annotation.Bean
import org.springframework.context.annotation.Configuration
import org.springframework.http.HttpMethod
import org.springframework.security.config.annotation.method.configuration.EnableMethodSecurity
import org.springframework.security.config.annotation.web.builders.HttpSecurity
import org.springframework.security.web.SecurityFilterChain
import org.springframework.security.web.authentication.AnonymousAuthenticationFilter
import org.springframework.web.servlet.HandlerExceptionResolver

/**
 * Decides what a guest can reach. Everything under /api needs a login unless it is listed here; the roles are checked
 * by the annotations of [AdminOnly] and its siblings on the controllers.
 */
@Configuration
@EnableMethodSecurity
class SecurityConfig(
    private val properties: DskProperties,
    @param:Qualifier("handlerExceptionResolver") private val exceptionResolver: HandlerExceptionResolver,
) {
    private val log = LoggerFactory.getLogger(javaClass)

    @Bean
    fun securityFilterChain(
        http: HttpSecurity,
        oidcLoginService: OidcLoginService,
        currentUserService: CurrentUserService,
    ): SecurityFilterChain {
        val frontend = properties.frontendUrl.trimEnd('/')

        http
            .authorizeHttpRequests {
                it.requestMatchers("/error", "/actuator/health/**").permitAll()
                // Only exist in the dev profile.
                it.requestMatchers("/v3/api-docs/**", "/swagger-ui/**", "/swagger-ui.html").permitAll()
                it.requestMatchers("/api/auth/**").permitAll()
                it.requestMatchers(
                    HttpMethod.GET,
                    "/api/news/**",
                    "/api/faq/**",
                    "/api/sports/**",
                    "/api/equipments/**",
                    "/api/images/**",
                    "/api/gym-reservations/calendar",
                ).permitAll()
                it.requestMatchers("/api/**").authenticated()
                it.anyRequest().denyAll()
            }
            // Sends the token in the XSRF-TOKEN cookie, and expects it back in the X-XSRF-TOKEN header.
            .csrf { it.spa() }
            .addFilterBefore(CurrentUserFilter(currentUserService), AnonymousAuthenticationFilter::class.java)
            // Errors of the filter chain get the same JSON shape as the errors of the controllers.
            .exceptionHandling {
                it.authenticationEntryPoint { request, response, exception ->
                    exceptionResolver.resolveException(request, response, null, exception)
                }
                it.accessDeniedHandler { request, response, exception ->
                    exceptionResolver.resolveException(request, response, null, exception)
                }
            }
            .oauth2Login { login ->
                login.loginPage("$frontend/login")
                login.userInfoEndpoint { it.oidcUserService(oidcLoginService) }
                login.defaultSuccessUrl("$frontend/", true)
                login.failureHandler { _, response, exception ->
                    log.warn("Login failed: {}", exception.message)
                    response.sendRedirect("$frontend/login?error=failed")
                }
            }
            // AuthController.logout replaces the built-in one, so that it is part of the API description.
            .logout { it.disable() }

        return http.build()
    }
}
