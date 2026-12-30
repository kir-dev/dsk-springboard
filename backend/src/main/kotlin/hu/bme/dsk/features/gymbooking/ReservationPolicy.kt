package hu.bme.dsk.features.gymbooking

import hu.bme.dsk.shared.Period
import hu.bme.dsk.shared.PeriodPolicy
import hu.bme.dsk.shared.config.DskProperties
import hu.bme.dsk.shared.errors.badRequest
import org.springframework.stereotype.Component
import java.time.Duration
import java.time.LocalDate

/** Decides which slots may be booked. Whether the slot is still free is checked by [ReservationService]. */
@Component
class ReservationPolicy(properties: DskProperties, private val periodPolicy: PeriodPolicy) {

    private val maxDuration: Duration = properties.gym.maxDuration
    private val maxDaysAhead: Long = properties.gym.maxDaysAhead

    /** Managers do not have to book one day ahead. */
    fun firstBookableDay(manager: Boolean): LocalDate =
        if (manager) periodPolicy.today() else periodPolicy.firstBookableDay()

    fun lastBookableDay(): LocalDate = periodPolicy.today().plusDays(maxDaysAhead)

    fun requireBookable(period: Period, manager: Boolean) {
        requireValidSlot(period)
        if (!manager) periodPolicy.requireOneDayAhead(period)
        requireNotPast(period)
    }

    /** Only managers can move a booking. The start of one that is going on may stay in the past. */
    fun requireMovable(from: Period, to: Period) {
        requireValidSlot(to)
        if (to.start != from.start) requireNotPast(to)
        if (to.end <= periodPolicy.now()) throw badRequest("A foglalás vége nem lehet a múltban.")
    }

    private fun requireValidSlot(period: Period) {
        periodPolicy.requireValid(period)
        if (Duration.between(period.start, period.end) > maxDuration) {
            throw badRequest("A boxterem egyszerre legfeljebb ${maxDuration.toHours()} órára foglalható.")
        }
        // Midnight still belongs to the day that ends with it.
        val firstDay = periodPolicy.local(period.start).toLocalDate()
        val lastDay = periodPolicy.local(period.end).minusNanos(1).toLocalDate()
        if (firstDay != lastDay) throw badRequest("A foglalásnak egy napon belül kell lennie.")
        if (firstDay > lastBookableDay()) {
            throw badRequest("A boxterem legfeljebb $maxDaysAhead nappal előre foglalható.")
        }
    }

    private fun requireNotPast(period: Period) {
        if (period.start < periodPolicy.now()) throw badRequest("Múltbeli időpont nem foglalható.")
    }
}
