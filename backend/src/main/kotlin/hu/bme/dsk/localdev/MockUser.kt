package hu.bme.dsk.localdev

import hu.bme.dsk.features.users.LoginProvider
import hu.bme.dsk.features.users.UserRole
import hu.bme.dsk.security.login.ExternalProfile

/** The test users of local development, one for every kind of permission. */
enum class MockUser(
    val provider: LoginProvider,
    val displayName: String,
    val roles: Set<UserRole> = emptySet(),
) {
    USER(LoginProvider.AUTHSCH, "Teszt Elek"),
    GOOGLE_USER(LoginProvider.GOOGLE, "Minta Márta"),
    MEMBER(LoginProvider.AUTHSCH, "Csapat Csaba", setOf(UserRole.MEMBER)),
    EQUIPMENT_RENTER(LoginProvider.AUTHSCH, "Leltár Lili", setOf(UserRole.EQUIPMENT_RENTER)),
    GYM_RENTER(LoginProvider.AUTHSCH, "Boxos Bendegúz", setOf(UserRole.GYM_RENTER)),
    BLOGGER(LoginProvider.AUTHSCH, "Hírvivő Hanna", setOf(UserRole.BLOGGER)),
    ADMIN(LoginProvider.AUTHSCH, "Admin Ádám", setOf(UserRole.ADMIN)),
    ;

    val profile: ExternalProfile
        get() = ExternalProfile(
            provider = provider,
            externalId = "mock-${name.lowercase()}",
            name = displayName,
            email = "${name.lowercase().replace('_', '.')}@example.com",
        )
}
