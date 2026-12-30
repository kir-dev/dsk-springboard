package hu.bme.dsk.features.equipment

import hu.bme.dsk.features.eventlog.EventCategory
import hu.bme.dsk.features.eventlog.EventLogService
import hu.bme.dsk.security.access.CurrentUserService
import hu.bme.dsk.shared.errors.conflict
import hu.bme.dsk.shared.errors.notFound
import org.springframework.stereotype.Service
import org.springframework.transaction.annotation.Transactional
import java.util.UUID

@Service
class SportService(
    private val sportRepository: SportRepository,
    private val equipmentRepository: EquipmentRepository,
    private val currentUserService: CurrentUserService,
    private val eventLogService: EventLogService,
) {

    @Transactional(readOnly = true)
    fun findAll(): List<SportDto> = sportRepository.findAllByArchivedFalseOrderByName().map(::SportDto)

    @Transactional
    fun create(dto: SaveSportDto): SportDto {
        val name = dto.name.trim()
        requireUniqueName(name, except = null)
        val sport = sportRepository.save(SportEntity(name))
        record("Új sport: $name")
        return SportDto(sport)
    }

    @Transactional
    fun update(id: UUID, dto: SaveSportDto): SportDto {
        val sport = require(id)
        val name = dto.name.trim()
        requireUniqueName(name, except = sport)
        val before = sport.name
        sport.name = name
        record("Átnevezett sport: $before -> $name")
        return SportDto(sport)
    }

    @Transactional
    fun delete(id: UUID) {
        val sport = require(id)
        if (equipmentRepository.existsBySportIdAndArchivedFalse(id)) {
            throw conflict("A sporthoz még tartoznak sportszerek, ezért nem törölhető.")
        }
        sport.archived = true
        record("Törölt sport: ${sport.name}")
    }

    private fun require(id: UUID) =
        sportRepository.findByIdAndArchivedFalse(id) ?: throw notFound("A sport nem található.")

    private fun requireUniqueName(name: String, except: SportEntity?) {
        val existing = sportRepository.findByNameIgnoreCaseAndArchivedFalse(name)
        if (existing != null && existing != except) throw conflict("Már van ilyen nevű sport.")
    }

    private fun record(message: String) =
        eventLogService.recordManaged(currentUserService.requireUser(), EventCategory.EQUIPMENT, message)
}
