package hu.bme.dsk.features.faq

import org.springframework.data.jpa.repository.JpaRepository
import java.util.UUID

interface FaqRepository : JpaRepository<FaqEntity, UUID> {

    fun findAllByOrderByPositionAscIdAsc(): List<FaqEntity>
}
