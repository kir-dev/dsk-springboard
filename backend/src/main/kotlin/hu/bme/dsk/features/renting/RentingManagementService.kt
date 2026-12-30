package hu.bme.dsk.features.renting

import hu.bme.dsk.features.eventlog.EventCategory
import hu.bme.dsk.features.eventlog.EventLogService
import hu.bme.dsk.features.users.UserEntity
import hu.bme.dsk.security.access.CurrentUserService
import hu.bme.dsk.shared.PageResponse
import hu.bme.dsk.shared.PeriodPolicy
import hu.bme.dsk.shared.containsIgnoreCase
import hu.bme.dsk.shared.errors.conflict
import hu.bme.dsk.shared.errors.notFound
import hu.bme.dsk.shared.pageRequest
import org.springframework.data.domain.Sort
import org.springframework.data.jpa.domain.Specification
import org.springframework.data.repository.findByIdOrNull
import org.springframework.stereotype.Service
import org.springframework.transaction.annotation.Transactional
import java.util.UUID

/** What equipment managers can do with the rentings of everybody. */
@Service
class RentingManagementService(
    private val rentingRepository: RentingRepository,
    private val periodPolicy: PeriodPolicy,
    private val currentUserService: CurrentUserService,
    private val eventLogService: EventLogService,
) {

    @Transactional(readOnly = true)
    fun findAll(statuses: Set<RentingStatus>, query: String?, page: Int, size: Int): PageResponse<ManagedRentingDto> {
        val filter = Specification<RentingEntity> { root, _, cb ->
            val conditions = buildList {
                if (statuses.isNotEmpty()) add(root.get<RentingStatus>("status").`in`(statuses))
                if (!query.isNullOrBlank()) {
                    val user = root.join<RentingEntity, UserEntity>("creatingUser")
                    add(
                        cb.or(
                            cb.containsIgnoreCase(user.get("displayName"), query),
                            cb.containsIgnoreCase(user.get("email"), query),
                        ),
                    )
                }
            }
            cb.and(*conditions.toTypedArray())
        }
        val pageable = pageRequest(page, size, Sort.by("startTime").descending())
        return PageResponse.of(rentingRepository.findAll(filter, pageable)) { ManagedRentingDto(it, periodPolicy.now()) }
    }

    @Transactional
    fun updateStatus(id: UUID, status: RentingStatus): ManagedRentingDto {
        val manager = currentUserService.requireUser()
        val renting = rentingRepository.findByIdOrNull(id) ?: throw notFound("A bérlés nem található.")
        val before = renting.status
        if (status !in before.managerSteps) {
            throw conflict("A bérlés állapota „${before.label}”, ezért nem lehet „${status.label}”.")
        }

        renting.status = status
        when (status) {
            RentingStatus.ISSUED -> {
                renting.issuingUser = manager
                renting.issuedAt = periodPolicy.now()
            }
            RentingStatus.RETURNED -> {
                renting.returningUser = manager
                renting.returnedAt = periodPolicy.now()
            }
            else -> Unit
        }
        eventLogService.recordManaged(
            manager,
            EventCategory.RENTING,
            "Bérlés ${before.label} -> ${status.label}: ${periodPolicy.format(renting.period)}",
            affected = renting.creatingUser,
        )
        return ManagedRentingDto(renting, periodPolicy.now())
    }
}
