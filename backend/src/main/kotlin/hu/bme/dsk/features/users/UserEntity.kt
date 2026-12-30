package hu.bme.dsk.features.users

import hu.bme.dsk.shared.BaseEntity
import jakarta.persistence.CollectionTable
import jakarta.persistence.Column
import jakarta.persistence.ElementCollection
import jakarta.persistence.Entity
import jakarta.persistence.EnumType
import jakarta.persistence.Enumerated
import jakarta.persistence.JoinColumn
import jakarta.persistence.Table
import java.time.Instant

enum class LoginProvider(val label: String) {
    AUTHSCH("AuthSCH"),
    GOOGLE("Google"),
}

@Entity
@Table(name = "users")
class UserEntity(
    var displayName: String,

    var email: String?,

    /** Id at AuthSCH. Exactly one of [authId] and [googleId] is set, the two accounts are not linked yet. */
    var authId: String? = null,

    var googleId: String? = null,

    grantedRoles: Set<UserRole> = emptySet(),

    val createdAt: Instant = Instant.now(),

    var lastLoginAt: Instant = createdAt,
) : BaseEntity() {

    /** Roles given by an admin, without the implied MEMBER. Change it with [grantOnly]. */
    @ElementCollection
    @CollectionTable(name = "user_roles", joinColumns = [JoinColumn(name = "user_id")])
    @Column(name = "role")
    @Enumerated(EnumType.STRING)
    protected var grantedRoles: MutableSet<UserRole> = (grantedRoles - UserRole.MEMBER).toMutableSet()

    val provider: LoginProvider
        get() = if (authId != null) LoginProvider.AUTHSCH else LoginProvider.GOOGLE

    /** The roles as an admin sees and edits them. */
    val roles: Set<UserRole>
        get() = (grantedRoles + UserRole.MEMBER).toSortedSet()

    /** Everything the user may act as. This is the only place that knows that an ADMIN has every role. */
    val effectiveRoles: Set<UserRole>
        get() = if (UserRole.ADMIN in grantedRoles) UserRole.entries.toSet() else roles

    fun hasRole(role: UserRole): Boolean = role in effectiveRoles

    fun grantOnly(roles: Set<UserRole>) {
        grantedRoles.retainAll(roles)
        grantedRoles.addAll(roles - UserRole.MEMBER)
    }
}
