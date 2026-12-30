package hu.bme.dsk.features.eventlog

import hu.bme.dsk.features.users.UserRole
import java.time.Instant
import java.time.LocalDate
import java.util.UUID

/** Has no e-mail addresses, because users also see it when a manager changed something of theirs. */
data class EventLogDto(
    val id: UUID,
    val createdAt: Instant,
    val category: EventCategory,
    val message: String,
    val actorName: String,
    val actorRole: UserRole,
    val affectedUserName: String?,
) {
    constructor(log: EventLogEntity) : this(
        id = log.id,
        createdAt = log.createdAt,
        category = log.category,
        message = log.message,
        actorName = log.actor.displayName,
        actorRole = log.actorRole,
        affectedUserName = log.affectedUser?.displayName,
    )
}

data class EventLogFilter(
    /** Part of the name or e-mail address of the actor or the affected user. Only for managers. */
    val query: String? = null,
    /** Only for managers; empty means every category. */
    val categories: Set<EventCategory> = emptySet(),
    val from: LocalDate? = null,
    /** This day is still included. */
    val to: LocalDate? = null,
)
