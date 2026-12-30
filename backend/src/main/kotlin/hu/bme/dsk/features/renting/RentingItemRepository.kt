package hu.bme.dsk.features.renting

import org.springframework.data.jpa.repository.JpaRepository
import org.springframework.data.jpa.repository.Query
import java.time.Instant
import java.util.UUID

interface RentingItemRepository : JpaRepository<RentingItemEntity, UUID> {

    /**
     * Pieces reserved by live rentings that overlap the period. Items that should already be back but were not
     * returned count as reserved for any later period, too.
     */
    @Query(
        """
        SELECT i.equipment.id AS equipmentId, SUM(i.count) AS reservedCount
        FROM RentingItemEntity i JOIN i.renting r
        WHERE i.equipment.id IN :equipmentIds
          AND r.status IN :liveStatuses
          AND r.startTime < :end
          AND (r.endTime > :start OR (r.status = hu.bme.dsk.features.renting.RentingStatus.ISSUED AND r.endTime <= :now))
        GROUP BY i.equipment.id
        """,
    )
    fun sumReserved(
        equipmentIds: Collection<UUID>,
        start: Instant,
        end: Instant,
        now: Instant,
        liveStatuses: Collection<RentingStatus> = RentingStatus.LIVE,
    ): List<ReservedCount>

    /** Items of rentings that are still going on or are yet to start. */
    @Query(
        """
        SELECT i FROM RentingItemEntity i JOIN FETCH i.renting r
        WHERE i.equipment.id = :equipmentId
          AND r.status IN :liveStatuses
          AND (r.endTime > :now OR r.status = hu.bme.dsk.features.renting.RentingStatus.ISSUED)
        """,
    )
    fun findUnfinished(
        equipmentId: UUID,
        now: Instant,
        liveStatuses: Collection<RentingStatus> = RentingStatus.LIVE,
    ): List<RentingItemEntity>

    interface ReservedCount {
        val equipmentId: UUID
        val reservedCount: Long
    }
}
