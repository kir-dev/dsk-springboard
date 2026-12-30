package hu.bme.dsk.security.login

import hu.bme.dsk.features.eventlog.EventCategory
import hu.bme.dsk.features.eventlog.EventLogService
import hu.bme.dsk.features.users.LoginProvider
import hu.bme.dsk.features.users.UserEntity
import hu.bme.dsk.features.users.UserRepository
import hu.bme.dsk.features.users.UserRole
import hu.bme.dsk.shared.config.DskProperties
import org.slf4j.LoggerFactory
import org.springframework.stereotype.Service
import org.springframework.transaction.annotation.Transactional
import java.time.Clock

/** A person as described by AuthSCH, Google or the local mock. */
data class ExternalProfile(
    val provider: LoginProvider,
    val externalId: String,
    val name: String?,
    val email: String?,
)

/** Common end of every login: finds or creates our own user for an external account. */
@Service
class LoginService(
    private val userRepository: UserRepository,
    private val eventLogService: EventLogService,
    private val properties: DskProperties,
    private val clock: Clock,
) {
    private val log = LoggerFactory.getLogger(javaClass)

    @Transactional
    fun login(profile: ExternalProfile): UserEntity {
        val user = find(profile) ?: create(profile)
        profile.name?.toDisplayName()?.let { user.displayName = it }
        profile.email?.takeIf(String::isNotBlank)?.let { user.email = it }
        user.lastLoginAt = clock.instant()

        if (profile.externalId in properties.adminIds && !user.hasRole(UserRole.ADMIN)) {
            user.grantOnly(user.roles + UserRole.ADMIN)
            eventLogService.recordOwn(user, EventCategory.USER, "Admin jog a beállítások alapján")
        }
        eventLogService.recordOwn(user, EventCategory.LOGIN, "Belépés (${profile.provider.label})")
        log.info("Login: user={} provider={}", user.id, profile.provider)
        return user
    }

    private fun find(profile: ExternalProfile): UserEntity? = when (profile.provider) {
        LoginProvider.AUTHSCH -> userRepository.findByAuthId(profile.externalId)
        LoginProvider.GOOGLE -> userRepository.findByGoogleId(profile.externalId)
    }

    private fun create(profile: ExternalProfile): UserEntity = userRepository.save(
        UserEntity(
            displayName = profile.name?.toDisplayName() ?: "Ismeretlen",
            email = profile.email,
            authId = profile.externalId.takeIf { profile.provider == LoginProvider.AUTHSCH },
            googleId = profile.externalId.takeIf { profile.provider == LoginProvider.GOOGLE },
            createdAt = clock.instant(),
        ),
    )

    private fun String.toDisplayName(): String? = trim().take(MAX_NAME_LENGTH).ifEmpty { null }

    private companion object {
        const val MAX_NAME_LENGTH = 120
    }
}
