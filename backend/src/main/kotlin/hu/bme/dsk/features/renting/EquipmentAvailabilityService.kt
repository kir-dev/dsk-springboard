package hu.bme.dsk.features.renting

import hu.bme.dsk.features.equipment.EquipmentEntity
import hu.bme.dsk.shared.Period
import hu.bme.dsk.shared.PeriodPolicy
import org.springframework.stereotype.Service
import org.springframework.transaction.annotation.Transactional
import java.time.Instant
import java.util.UUID

/** Answers how many pieces are free. Always calculated from the rentings, so it cannot get out of step with them. */
@Service
class EquipmentAvailabilityService(
    private val rentingItemRepository: RentingItemRepository,
    private val periodPolicy: PeriodPolicy,
) {

    /** Free pieces during the whole [period] by equipment id: all pieces minus every live renting that overlaps it. */
    @Transactional(readOnly = true)
    fun availableCounts(equipments: List<EquipmentEntity>, period: Period): Map<UUID, Int> {
        if (equipments.isEmpty()) return emptyMap()
        val reserved = rentingItemRepository
            .sumReserved(equipments.map { it.id }, period.start, period.end, periodPolicy.now())
            .associate { it.equipmentId to it.reservedCount.toInt() }
        return equipments.associate { it.id to (it.count - (reserved[it.id] ?: 0)).coerceAtLeast(0) }
    }

    /** The most pieces that are promised at the same time from now on. The stock must not go below this. */
    @Transactional(readOnly = true)
    fun peakReservedCount(equipment: EquipmentEntity): Int {
        val now = periodPolicy.now()
        val reservations = rentingItemRepository.findUnfinished(equipment.id, now).map {
            val end = if (it.renting.isOverdue(now)) Instant.MAX else it.renting.endTime
            Reservation(Period(it.renting.startTime, end), it.count)
        }
        return peak(reservations)
    }

    internal data class Reservation(val period: Period, val count: Int)

    internal companion object {
        /** The usage can only grow when a renting starts, so it is enough to look at those moments. */
        fun peak(reservations: List<Reservation>): Int = reservations.maxOfOrNull { (moment, _) ->
            reservations
                .filter { it.period.start <= moment.start && moment.start < it.period.end }
                .sumOf { it.count }
        } ?: 0
    }
}
