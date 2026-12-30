package hu.bme.dsk.security

import hu.bme.dsk.security.login.AUTHSCH
import org.springframework.mock.web.MockHttpSession
import org.springframework.security.core.authority.SimpleGrantedAuthority
import org.springframework.security.core.context.SecurityContextImpl
import org.springframework.security.oauth2.client.authentication.OAuth2AuthenticationToken
import org.springframework.security.oauth2.core.oidc.OidcIdToken
import org.springframework.security.oauth2.core.oidc.user.DefaultOidcUser
import org.springframework.security.oauth2.core.oidc.user.OidcUser
import org.springframework.security.web.context.HttpSessionSecurityContextRepository.SPRING_SECURITY_CONTEXT_KEY
import java.time.Instant

/** The answer of AuthSCH or Google about a person who has just logged in there. */
fun oidcUser(subject: String, name: String? = "Kiss Anna", email: String? = "anna@example.com"): OidcUser {
    val claims = listOfNotNull("sub" to subject, name?.let { "name" to it }, email?.let { "email" to it }).toMap()
    val token = OidcIdToken("token", Instant.now(), Instant.now().plusSeconds(60), claims)
    return DefaultOidcUser(listOf(SimpleGrantedAuthority("OIDC_USER")), token)
}

/** The session that Spring Security creates at the end of a real login. */
fun sessionOf(principal: OidcUser) = MockHttpSession().apply {
    val authentication = OAuth2AuthenticationToken(principal, principal.authorities, AUTHSCH)
    setAttribute(SPRING_SECURITY_CONTEXT_KEY, SecurityContextImpl(authentication))
}
