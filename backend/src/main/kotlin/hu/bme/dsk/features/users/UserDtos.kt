package hu.bme.dsk.features.users

import java.time.Instant
import java.util.UUID

/** The logged in user. [roles] contains every usable role, so an admin has all of them. */
data class CurrentUserDto(
    val id: UUID,
    val displayName: String,
    val email: String?,
    val provider: LoginProvider,
    val roles: Set<UserRole>,
) {
    constructor(user: UserEntity) : this(user.id, user.displayName, user.email, user.provider, user.effectiveRoles)
}

/** Name and e-mail address of a person. Only for the manager of the given area and for admins. */
data class UserContactDto(
    val id: UUID,
    val displayName: String,
    val email: String?,
) {
    constructor(user: UserEntity) : this(user.id, user.displayName, user.email)
}

/** A user as an admin sees them. */
data class ManagedUserDto(
    val id: UUID,
    val displayName: String,
    val email: String?,
    val provider: LoginProvider,
    val roles: Set<UserRole>,
    val createdAt: Instant,
    val lastLoginAt: Instant,
) {
    constructor(user: UserEntity) : this(
        id = user.id,
        displayName = user.displayName,
        email = user.email,
        provider = user.provider,
        roles = user.roles,
        createdAt = user.createdAt,
        lastLoginAt = user.lastLoginAt,
    )
}

data class UpdateRolesDto(val roles: Set<UserRole>)
