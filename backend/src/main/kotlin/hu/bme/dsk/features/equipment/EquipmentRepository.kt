package hu.bme.dsk.features.equipment

import jakarta.persistence.LockModeType
import org.springframework.data.jpa.repository.JpaRepository
import org.springframework.data.jpa.repository.JpaSpecificationExecutor
import org.springframework.data.jpa.repository.Lock
import org.springframework.data.jpa.repository.Query
import java.util.UUID

interface EquipmentRepository : JpaRepository<EquipmentEntity, UUID>, JpaSpecificationExecutor<EquipmentEntity> {

    fun findByIdAndArchivedFalse(id: UUID): EquipmentEntity?

    fun findAllByIdInAndArchivedFalse(ids: Collection<UUID>): List<EquipmentEntity>

    fun existsBySportIdAndArchivedFalse(sportId: UUID): Boolean

    /**
     * Makes everybody else who wants to rent or change these items wait until the end of the transaction, so the last
     * piece cannot be given to two people. The fixed order prevents two requests from waiting for each other.
     */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT e FROM EquipmentEntity e WHERE e.id IN :ids AND e.archived = false ORDER BY e.id")
    fun lockAll(ids: Collection<UUID>): List<EquipmentEntity>
}
