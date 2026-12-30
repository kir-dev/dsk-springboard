package hu.bme.dsk.security.login

import hu.bme.dsk.features.users.LoginProvider
import hu.bme.dsk.security.access.DskOidcUser
import org.springframework.security.oauth2.client.oidc.userinfo.OidcUserRequest
import org.springframework.security.oauth2.client.oidc.userinfo.OidcUserService
import org.springframework.security.oauth2.client.userinfo.OAuth2UserService
import org.springframework.security.oauth2.core.oidc.user.OidcUser
import org.springframework.stereotype.Service

/** Called by Spring Security after AuthSCH or Google has confirmed the identity of the user. */
@Service
class OidcLoginService(private val loginService: LoginService) : OAuth2UserService<OidcUserRequest, OidcUser> {

    private val delegate = OidcUserService()

    override fun loadUser(request: OidcUserRequest): OidcUser =
        login(request.clientRegistration.registrationId, delegate.loadUser(request))

    fun login(registrationId: String, oidcUser: OidcUser): DskOidcUser {
        val user = loginService.login(
            ExternalProfile(
                provider = LoginProvider.valueOf(registrationId.uppercase()),
                externalId = requireNotNull(oidcUser.subject) { "The ID token has no subject" },
                name = oidcUser.fullName,
                email = oidcUser.email,
            ),
        )
        return DskOidcUser(user.id, oidcUser)
    }
}
