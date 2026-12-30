package hu.bme.dsk.security.access

import hu.bme.dsk.features.users.UserEntity
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken
import org.springframework.security.core.Authentication
import org.springframework.security.core.authority.SimpleGrantedAuthority
import org.springframework.security.oauth2.core.oidc.user.OidcUser
import java.io.Serializable
import java.util.UUID

/** What the session remembers about a login. Everything else is read from the database, so it is never outdated. */
interface DskPrincipal {
    val userId: UUID
}

data class SessionUser(override val userId: UUID) : DskPrincipal, Serializable

/** Principal of a real AuthSCH or Google login. */
class DskOidcUser(override val userId: UUID, oidcUser: OidcUser) : OidcUser by oidcUser, DskPrincipal

/** The authentication of a request, with the roles the user has at this moment. */
fun authenticationOf(user: UserEntity): Authentication = UsernamePasswordAuthenticationToken.authenticated(
    SessionUser(user.id),
    null,
    user.effectiveRoles.map { SimpleGrantedAuthority("ROLE_${it.name}") },
)
