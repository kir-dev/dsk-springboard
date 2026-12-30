package hu.bme.dsk.features.users

import hu.bme.dsk.features.eventlog.EventCategory
import hu.bme.dsk.features.eventlog.EventLogService
import hu.bme.dsk.security.access.CurrentUserService
import hu.bme.dsk.shared.PageResponse
import hu.bme.dsk.shared.containsIgnoreCase
import hu.bme.dsk.shared.errors.badRequest
import hu.bme.dsk.shared.errors.notFound
import hu.bme.dsk.shared.pageRequest
import org.springframework.data.domain.Sort
import org.springframework.data.jpa.domain.Specification
import org.springframework.data.repository.findByIdOrNull
import org.springframework.stereotype.Service
import org.springframework.transaction.annotation.Transactional
import java.util.UUID

@Service
class UserService(
    private val userRepository: UserRepository,
    private val currentUserService: CurrentUserService,
    private val eventLogService: EventLogService,
) {

    @Transactional(readOnly = true)
    fun findUsers(query: String?, role: UserRole?, page: Int, size: Int): PageResponse<ManagedUserDto> {
        val filter = Specification<UserEntity> { root, _, cb ->
            val conditions = buildList {
                if (!query.isNullOrBlank()) {
                    add(
                        cb.or(
                            cb.containsIgnoreCase(root.get("displayName"), query),
                            cb.containsIgnoreCase(root.get("email"), query),
                        ),
                    )
                }
                // Everybody is a USER, so that value does not narrow the list.
                if (role != null && role != UserRole.USER) {
                    add(cb.isMember(role, root.get<Set<UserRole>>("grantedRoles")))
                }
            }
            cb.and(*conditions.toTypedArray())
        }
        return PageResponse.of(userRepository.findAll(filter, pageRequest(page, size, Sort.by("displayName"))), ::ManagedUserDto)
    }

    @Transactional
    fun updateRoles(userId: UUID, roles: Set<UserRole>): ManagedUserDto {
        val admin = currentUserService.requireUser()
        val user = userRepository.findByIdOrNull(userId) ?: throw notFound("A felhasználó nem található.")

        // This also guarantees that at least one admin always remains.
        if (user == admin && UserRole.ADMIN !in roles) {
            throw badRequest("A saját admin jogodat nem veheted el.")
        }

        val before = user.roles
        val titlesBefore = user.titles()
        user.grantOnly(roles)
        if (user.roles != before) {
            eventLogService.recordManaged(
                admin,
                EventCategory.USER,
                "Jogok: $titlesBefore -> ${user.titles()}",
                affected = user,
            )
        }
        return ManagedUserDto(user)
    }

    /** "felhasználó" is only worth mentioning if there is nothing else. */
    private fun UserEntity.titles(): String =
        (roles - UserRole.USER).ifEmpty { setOf(UserRole.USER) }.joinToString { it.label }
}
