package hu.bme.dsk.shared

import hu.bme.dsk.shared.config.DskProperties
import hu.bme.dsk.shared.errors.badRequest
import org.springframework.stereotype.Component
import java.time.Clock
import java.time.Instant
import java.time.LocalDate
import java.time.LocalTime
import java.time.ZonedDateTime
import java.time.format.DateTimeFormatter

/** A time range that includes its start but not its end, so two touching periods do not overlap. */
data class Period(val start: Instant, val end: Instant)

private const val MINUTES_PER_DAY = 24 * 60

/** Time rules shared by equipment rentings and gym reservations. */
@Component
class PeriodPolicy(properties: DskProperties, private val clock: Clock) {

    private val hours = properties.openingHours
    private val openMinute = minuteOfDay(hours.open)
    private val closeMinute = endMinuteOfDay(hours.close)
    private val stepMinutes = hours.step.toMinutes().toInt()

    fun now(): Instant = clock.instant()

    fun today(): LocalDate = LocalDate.now(clock)

    fun local(time: Instant): ZonedDateTime = time.atZone(clock.zone)

    /** "One day ahead" means that the earliest possible day is the next calendar day. */
    fun firstBookableDay(): LocalDate = today().plusDays(1)

    fun format(period: Period): String =
        "${FORMAT.format(local(period.start))} - ${FORMAT.format(local(period.end))}"

    /** The end must follow the start, and both must be on a half hour within the opening hours. */
    fun requireValid(period: Period) {
        if (period.end <= period.start) throw badRequest("A befejezésnek a kezdés után kell lennie.")

        val start = local(period.start).toLocalTime()
        val end = local(period.end).toLocalTime()
        if (!isOnStep(start) || !isOnStep(end)) {
            throw badRequest("Az időpontok csak $stepMinutes perces lépésekben adhatók meg.")
        }
        val startOk = minuteOfDay(start) in openMinute until closeMinute
        val endOk = endMinuteOfDay(end) in openMinute..closeMinute
        if (!startOk || !endOk) {
            throw badRequest("Az időpontoknak ${hours.open.hour} és ${closeMinute / 60} óra közé kell esniük.")
        }
    }

    fun requireOneDayAhead(period: Period) {
        if (local(period.start).toLocalDate() < firstBookableDay()) {
            throw badRequest("Legkorábban a következő napra lehet időpontot kérni.")
        }
    }

    private fun isOnStep(time: LocalTime) =
        time.second == 0 && time.nano == 0 && minuteOfDay(time) % stepMinutes == 0

    private fun minuteOfDay(time: LocalTime) = time.hour * 60 + time.minute

    /** As an end, midnight is 24:00 of the previous day. */
    private fun endMinuteOfDay(time: LocalTime) = minuteOfDay(time).let { if (it == 0) MINUTES_PER_DAY else it }

    private companion object {
        val FORMAT: DateTimeFormatter = DateTimeFormatter.ofPattern("yyyy. MM. dd. HH:mm")
    }
}
