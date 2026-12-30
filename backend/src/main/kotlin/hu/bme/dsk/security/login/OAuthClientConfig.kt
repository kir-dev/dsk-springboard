package hu.bme.dsk.security.login

import hu.bme.dsk.shared.config.DskProperties
import org.springframework.context.annotation.Bean
import org.springframework.context.annotation.Configuration
import org.springframework.security.config.oauth2.client.CommonOAuth2Provider
import org.springframework.security.oauth2.client.registration.ClientRegistration
import org.springframework.security.oauth2.client.registration.ClientRegistrationRepository
import org.springframework.security.oauth2.core.AuthorizationGrantType
import org.springframework.security.oauth2.core.oidc.IdTokenClaimNames

const val AUTHSCH = "authsch"
const val GOOGLE = "google"

/** The login providers that have a client configured. The others are simply not offered. */
class LoginProviders(val registrations: List<ClientRegistration>) : ClientRegistrationRepository {
    override fun findByRegistrationId(registrationId: String): ClientRegistration? =
        registrations.find { it.registrationId == registrationId }
}

@Configuration
class OAuthClientConfig(private val properties: DskProperties) {

    @Bean
    fun loginProviders(): LoginProviders = LoginProviders(
        listOfNotNull(
            properties.auth.authsch.takeIf { it.configured }?.let(::authsch),
            properties.auth.google.takeIf { it.configured }?.let(::google),
        ),
    )

    /**
     * The addresses come from https://auth.sch.bme.hu/.well-known/openid-configuration. They are written out so that
     * the application also starts when AuthSCH cannot be reached.
     */
    private fun authsch(client: DskProperties.Client): ClientRegistration =
        ClientRegistration.withRegistrationId(AUTHSCH)
            .clientName("AuthSCH")
            .clientId(client.clientId)
            .clientSecret(client.clientSecret)
            .redirectUri(client.redirectUri)
            .authorizationGrantType(AuthorizationGrantType.AUTHORIZATION_CODE)
            .scope("openid", "profile", "email")
            .issuerUri("https://auth.sch.bme.hu")
            .authorizationUri("https://auth.sch.bme.hu/site/login")
            .tokenUri("https://auth.sch.bme.hu/oauth2/token")
            .userInfoUri("https://auth.sch.bme.hu/oidc/userinfo")
            .jwkSetUri("https://auth.sch.bme.hu/oidc/jwks")
            .userNameAttributeName(IdTokenClaimNames.SUB)
            .build()

    private fun google(client: DskProperties.Client): ClientRegistration =
        CommonOAuth2Provider.GOOGLE.getBuilder(GOOGLE)
            .clientId(client.clientId)
            .clientSecret(client.clientSecret)
            .redirectUri(client.redirectUri)
            .build()
}
