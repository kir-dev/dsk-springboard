package hu.bme.dsk.features.equipment

import org.springframework.data.jpa.repository.JpaRepository
import java.util.UUID

interface SportRepository : JpaRepository<SportEntity, UUID> {

    fun findAllByArchivedFalseOrderByName(): List<SportEntity>

    fun findByIdAndArchivedFalse(id: UUID): SportEntity?

    fun findByNameIgnoreCaseAndArchivedFalse(name: String): SportEntity?
}
