package hu.bme.dsk.features.gymbooking

import org.springframework.data.domain.Page
import org.springframework.data.domain.Pageable
import org.springframework.data.jpa.repository.JpaRepository
import org.springframework.data.jpa.repository.JpaSpecificationExecutor
import org.springframework.data.jpa.repository.Query
import java.time.Instant
import java.util.UUID

interface ReservationRepository :
    JpaRepository<ReservationEntity, UUID>,
    JpaSpecificationExecutor<ReservationEntity> {

    @Query(
        """
        SELECT r FROM ReservationEntity r JOIN FETCH r.creatingUser
        WHERE r.status = hu.bme.dsk.features.gymbooking.ReservationStatus.BOOKED
          AND r.startTime < :end AND r.endTime > :start
        ORDER BY r.startTime
        """,
    )
    fun findBookedBetween(start: Instant, end: Instant): List<ReservationEntity>

    fun findAllByCreatingUserId(userId: UUID, pageable: Pageable): Page<ReservationEntity>

    fun findByIdAndCreatingUserId(id: UUID, userId: UUID): ReservationEntity?
}
