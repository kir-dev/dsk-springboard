package hu.bme.dsk.features.equipment

import hu.bme.dsk.features.eventlog.EventCategory
import hu.bme.dsk.features.eventlog.EventLogService
import hu.bme.dsk.features.renting.EquipmentAvailabilityService
import hu.bme.dsk.security.access.CurrentUserService
import hu.bme.dsk.shared.PageResponse
import hu.bme.dsk.shared.Period
import hu.bme.dsk.shared.containsIgnoreCase
import hu.bme.dsk.shared.errors.conflict
import hu.bme.dsk.shared.errors.notFound
import hu.bme.dsk.shared.pageRequest
import org.springframework.data.domain.Sort
import org.springframework.data.jpa.domain.Specification
import org.springframework.stereotype.Service
import org.springframework.transaction.annotation.Transactional
import java.util.UUID

@Service
class EquipmentService(
    private val equipmentRepository: EquipmentRepository,
    private val sportRepository: SportRepository,
    private val availabilityService: EquipmentAvailabilityService,
    private val currentUserService: CurrentUserService,
    private val eventLogService: EventLogService,
) {

    @Transactional(readOnly = true)
    fun search(
        query: String?,
        sportId: UUID?,
        sort: EquipmentSort,
        period: Period?,
        page: Int,
        size: Int,
    ): PageResponse<EquipmentDto> {
        val filter = Specification<EquipmentEntity> { root, _, cb ->
            val conditions = buildList {
                add(cb.isFalse(root.get("archived")))
                if (!query.isNullOrBlank()) add(cb.containsIgnoreCase(root.get("name"), query))
                if (sportId != null) add(cb.equal(root.get<SportEntity>("sport").get<UUID>("id"), sportId))
            }
            cb.and(*conditions.toTypedArray())
        }
        val byName = Sort.by("name").let { if (sort == EquipmentSort.NAME_DESC) it.descending() else it }
        val result = equipmentRepository.findAll(filter, pageRequest(page, size, byName))

        val available = period?.let { availabilityService.availableCounts(result.content, it) }
        return PageResponse.of(result) { EquipmentDto(it, available?.getValue(it.id)) }
    }

    @Transactional(readOnly = true)
    fun find(id: UUID): EquipmentDto = EquipmentDto(
        equipmentRepository.findByIdAndArchivedFalse(id) ?: throw notFound(NOT_FOUND),
    )

    @Transactional
    fun create(dto: SaveEquipmentDto): EquipmentDto {
        val equipment = equipmentRepository.save(
            EquipmentEntity(
                sport = requireSport(dto.sportId),
                name = dto.name.trim(),
                description = dto.description.trim(),
                count = dto.count,
            ),
        )
        record("Új sportszer: ${equipment.name} (${equipment.count} db)")
        return EquipmentDto(equipment)
    }

    @Transactional
    fun update(id: UUID, dto: SaveEquipmentDto): EquipmentDto {
        val equipment = requireLocked(id)
        val inUse = availabilityService.peakReservedCount(equipment)
        if (dto.count < inUse) {
            throw conflict("Élő bérlésekben egyszerre $inUse db szerepel, ennél kevesebb nem adható meg.")
        }

        val before = "${equipment.name} (${equipment.count} db)"
        equipment.sport = requireSport(dto.sportId)
        equipment.name = dto.name.trim()
        equipment.description = dto.description.trim()
        equipment.count = dto.count
        record("Módosított sportszer: $before -> ${equipment.name} (${equipment.count} db)")
        return EquipmentDto(equipment)
    }

    @Transactional
    fun delete(id: UUID) {
        val equipment = requireLocked(id)
        if (availabilityService.peakReservedCount(equipment) > 0) {
            throw conflict("A sportszer élő bérlésben szerepel, ezért nem törölhető.")
        }
        equipment.archived = true
        record("Törölt sportszer: ${equipment.name}")
    }

    /** Returns the name of the image that was replaced. */
    @Transactional
    fun changeImage(id: UUID, image: String?): String? {
        val equipment = requireLocked(id)
        val before = equipment.image
        equipment.image = image
        record("${if (image == null) "Törölt" else "Új"} kép: ${equipment.name}")
        return before
    }

    private fun requireLocked(id: UUID) =
        equipmentRepository.lockAll(listOf(id)).firstOrNull() ?: throw notFound(NOT_FOUND)

    private fun requireSport(id: UUID) =
        sportRepository.findByIdAndArchivedFalse(id) ?: throw notFound("A sport nem található.")

    private fun record(message: String) =
        eventLogService.recordManaged(currentUserService.requireUser(), EventCategory.EQUIPMENT, message)

    private companion object {
        const val NOT_FOUND = "A sportszer nem található."
    }
}
