package hu.bme.dsk.features.eventlog

import hu.bme.dsk.features.users.UserEntity
import hu.bme.dsk.features.users.UserRole
import hu.bme.dsk.security.access.CurrentUserService
import hu.bme.dsk.shared.PageResponse
import hu.bme.dsk.shared.containsIgnoreCase
import hu.bme.dsk.shared.pageRequest
import jakarta.persistence.criteria.JoinType
import org.springframework.data.domain.Sort
import org.springframework.data.jpa.domain.Specification
import org.springframework.security.access.AccessDeniedException
import org.springframework.stereotype.Service
import org.springframework.transaction.annotation.Propagation
import org.springframework.transaction.annotation.Transactional
import java.time.Clock
import java.time.Instant

/**
 * The event log. The record functions run in the transaction of the caller, so an entry exists exactly when the
 * change itself was saved.
 */
@Service
class EventLogService(
    private val eventLogRepository: EventLogRepository,
    private val currentUserService: CurrentUserService,
    private val clock: Clock,
) {

    /** Users did something with their own things, which needs no special role. */
    @Transactional(propagation = Propagation.MANDATORY)
    fun recordOwn(user: UserEntity, category: EventCategory, message: String) {
        save(user, UserRole.MEMBER, user, category, message)
    }

    /** Somebody used the role that manages the category. The [affected] user will see the entry, too. */
    @Transactional(propagation = Propagation.MANDATORY)
    fun recordManaged(manager: UserEntity, category: EventCategory, message: String, affected: UserEntity? = null) {
        val role = if (UserRole.ADMIN in manager.roles) UserRole.ADMIN else category.managerRole
        save(manager, role, affected, category, message)
    }

    private fun save(
        actor: UserEntity,
        role: UserRole,
        affected: UserEntity?,
        category: EventCategory,
        message: String,
    ) {
        eventLogRepository.save(EventLogEntity(actor, role, affected, category, message, clock.instant()))
    }

    /** The entries the logged in user may see, newest first. The filter can only narrow them further. */
    @Transactional(readOnly = true)
    fun findVisible(filter: EventLogFilter, page: Int, size: Int): PageResponse<EventLogDto> {
        val user = currentUserService.requireUser()
        val managedCategories = EventCategory.entries.filter { user.hasRole(it.managerRole) }
        if (managedCategories.isEmpty() && (!filter.query.isNullOrBlank() || filter.categories.isNotEmpty())) {
            throw AccessDeniedException("Only managers can filter by user or category")
        }

        val logs = eventLogRepository.findAll(
            visibleTo(user, managedCategories).and(matches(filter)),
            pageRequest(page, size, Sort.by("createdAt").descending()),
        )
        return PageResponse.of(logs, ::EventLogDto)
    }

    private fun visibleTo(user: UserEntity, managedCategories: List<EventCategory>) =
        Specification<EventLogEntity> { root, _, cb ->
            cb.or(
                cb.equal(root.get<UserEntity>("actor"), user),
                cb.equal(root.get<UserEntity>("affectedUser"), user),
                root.get<EventCategory>("category").`in`(managedCategories),
            )
        }

    private fun matches(filter: EventLogFilter) = Specification<EventLogEntity> { root, _, cb ->
        val conditions = buildList {
            if (filter.categories.isNotEmpty()) add(root.get<EventCategory>("category").`in`(filter.categories))
            filter.from?.let {
                add(cb.greaterThanOrEqualTo(root.get("createdAt"), it.atStartOfDay(clock.zone).toInstant()))
            }
            filter.to?.let {
                val nextDay: Instant = it.plusDays(1).atStartOfDay(clock.zone).toInstant()
                add(cb.lessThan(root.get("createdAt"), nextDay))
            }
            if (!filter.query.isNullOrBlank()) {
                val people = listOf(
                    root.join<EventLogEntity, UserEntity>("actor"),
                    root.join<EventLogEntity, UserEntity>("affectedUser", JoinType.LEFT),
                )
                val matching = people.flatMap {
                    listOf(
                        cb.containsIgnoreCase(it.get("displayName"), filter.query),
                        cb.containsIgnoreCase(it.get("email"), filter.query),
                    )
                }
                add(cb.or(*matching.toTypedArray()))
            }
        }
        cb.and(*conditions.toTypedArray())
    }
}
