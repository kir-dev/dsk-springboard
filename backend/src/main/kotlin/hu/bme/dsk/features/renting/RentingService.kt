package hu.bme.dsk.features.renting

import hu.bme.dsk.features.equipment.EquipmentDto
import hu.bme.dsk.features.equipment.EquipmentRepository
import hu.bme.dsk.features.eventlog.EventCategory
import hu.bme.dsk.features.eventlog.EventLogService
import hu.bme.dsk.security.access.CurrentUserService
import hu.bme.dsk.shared.PageResponse
import hu.bme.dsk.shared.Period
import hu.bme.dsk.shared.PeriodPolicy
import hu.bme.dsk.shared.errors.badRequest
import hu.bme.dsk.shared.errors.conflict
import hu.bme.dsk.shared.errors.notFound
import hu.bme.dsk.shared.pageRequest
import org.springframework.data.domain.Sort
import org.springframework.stereotype.Service
import org.springframework.transaction.annotation.Transactional
import java.util.UUID

/** What users can do with their own rentings. */
@Service
class RentingService(
    private val rentingRepository: RentingRepository,
    private val equipmentRepository: EquipmentRepository,
    private val availabilityService: EquipmentAvailabilityService,
    private val periodPolicy: PeriodPolicy,
    private val currentUserService: CurrentUserService,
    private val eventLogService: EventLogService,
) {

    @Transactional
    fun create(dto: CreateRentingDto): RentingDto {
        val user = currentUserService.requireUser()
        val period = Period(dto.startTime, dto.endTime)
        periodPolicy.requireValid(period)
        periodPolicy.requireOneDayAhead(period)

        val requested = dto.items.associate { it.equipmentId to it.count }
        if (requested.size != dto.items.size) throw badRequest("Egy sportszer csak egyszer szerepelhet a kérésben.")

        // Locked until the end of the transaction, so nobody can take the same pieces between the check and the save.
        val equipments = equipmentRepository.lockAll(requested.keys)
        if (equipments.size != requested.size) throw notFound("Az egyik kiválasztott sportszer már nem elérhető.")

        val available = availabilityService.availableCounts(equipments, period)
        val missing = equipments.filter { available.getValue(it.id) < requested.getValue(it.id) }
        if (missing.isNotEmpty()) {
            throw conflict(
                "Nincs elég szabad darab a választott időszakban: " +
                    missing.joinToString { "${it.name} (szabad: ${available[it.id]} db)" },
            )
        }

        val renting = RentingEntity(user, period.start, period.end, createdAt = periodPolicy.now())
        equipments.mapTo(renting.items) { RentingItemEntity(renting, it, requested.getValue(it.id)) }
        rentingRepository.save(renting)
        eventLogService.recordOwn(
            user,
            EventCategory.RENTING,
            "Bérlési kérés: ${periodPolicy.format(period)} (${renting.itemSummary})",
        )
        return RentingDto(renting, periodPolicy.now())
    }

    @Transactional(readOnly = true)
    fun findOwn(page: Int, size: Int): PageResponse<RentingDto> {
        val rentings = rentingRepository.findAllByCreatingUserId(
            currentUserService.requireUser().id,
            pageRequest(page, size, Sort.by("startTime").descending()),
        )
        return PageResponse.of(rentings) { RentingDto(it, periodPolicy.now()) }
    }

    @Transactional
    fun cancelOwn(id: UUID): RentingDto {
        val user = currentUserService.requireUser()
        // Somebody else's renting looks exactly like a missing one.
        val renting = rentingRepository.findByIdAndCreatingUserId(id, user.id)
            ?: throw notFound("A bérlés nem található.")
        if (!renting.status.cancellable) throw conflict("Ez a bérlés már nem vonható vissza.")

        renting.status = RentingStatus.CANCELLED
        eventLogService.recordOwn(
            user,
            EventCategory.RENTING,
            "Visszavont bérlés: ${periodPolicy.format(renting.period)}",
        )
        return RentingDto(renting, periodPolicy.now())
    }

    /** Current state of the items of a cart. Equipment that no longer exists is missing from the result. */
    @Transactional(readOnly = true)
    fun checkAvailability(equipmentIds: Set<UUID>, period: Period): List<EquipmentDto> {
        periodPolicy.requireValid(period)
        if (equipmentIds.size > MAX_CART_ITEMS) throw badRequest("Túl sok sportszer.")
        val equipments = equipmentRepository.findAllByIdInAndArchivedFalse(equipmentIds)
        val available = availabilityService.availableCounts(equipments, period)
        return equipments.map { EquipmentDto(it, available.getValue(it.id)) }
    }

    private companion object {
        const val MAX_CART_ITEMS = 100
    }
}
