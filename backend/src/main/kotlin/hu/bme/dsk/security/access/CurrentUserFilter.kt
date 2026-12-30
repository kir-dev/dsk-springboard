package hu.bme.dsk.security.access

import jakarta.servlet.FilterChain
import jakarta.servlet.http.HttpServletRequest
import jakarta.servlet.http.HttpServletResponse
import org.springframework.security.core.context.SecurityContextHolder
import org.springframework.web.filter.OncePerRequestFilter

/**
 * Reloads the roles of the logged in user for every request. Without this a role taken away by an admin would keep
 * working until the user logs out.
 *
 * Not a bean on purpose: Spring Boot would register it a second time, outside the security filter chain.
 */
class CurrentUserFilter(private val currentUserService: CurrentUserService) : OncePerRequestFilter() {

    override fun doFilterInternal(request: HttpServletRequest, response: HttpServletResponse, chain: FilterChain) {
        val principal = SecurityContextHolder.getContext().authentication?.principal
        if (principal is DskPrincipal) {
            val authentication = currentUserService.authenticate(principal.userId)
            SecurityContextHolder.setContext(
                SecurityContextHolder.createEmptyContext().also { it.authentication = authentication },
            )
        }
        chain.doFilter(request, response)
    }
}
