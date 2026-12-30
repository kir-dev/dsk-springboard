package hu.bme.dsk.features.renting

import org.springframework.data.domain.Page
import org.springframework.data.domain.Pageable
import org.springframework.data.jpa.repository.JpaRepository
import org.springframework.data.jpa.repository.JpaSpecificationExecutor
import java.util.UUID

interface RentingRepository : JpaRepository<RentingEntity, UUID>, JpaSpecificationExecutor<RentingEntity> {

    fun findAllByCreatingUserId(userId: UUID, pageable: Pageable): Page<RentingEntity>

    fun findByIdAndCreatingUserId(id: UUID, userId: UUID): RentingEntity?
}
