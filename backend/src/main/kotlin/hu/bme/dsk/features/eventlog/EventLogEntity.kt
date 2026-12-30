package hu.bme.dsk.features.eventlog

import hu.bme.dsk.features.users.UserEntity
import hu.bme.dsk.features.users.UserRole
import hu.bme.dsk.shared.BaseEntity
import jakarta.persistence.Entity
import jakarta.persistence.EnumType
import jakarta.persistence.Enumerated
import jakarta.persistence.FetchType
import jakarta.persistence.JoinColumn
import jakarta.persistence.ManyToOne
import jakarta.persistence.Table
import java.time.Instant

@Entity
@Table(name = "audit_log")
class EventLogEntity(
    /** Who did it. */
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "actor_id")
    val actor: UserEntity,

    /** In which role. Stored, because the roles of the actor may change later. */
    @Enumerated(EnumType.STRING)
    val actorRole: UserRole,

    /** Whose login, booking, renting or roles it is about. Null for things without an owner, such as news. */
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "affected_user_id")
    val affectedUser: UserEntity?,

    @Enumerated(EnumType.STRING)
    val category: EventCategory,

    /** Shown on the profile page, therefore in Hungarian. */
    val message: String,

    val createdAt: Instant,
) : BaseEntity()
