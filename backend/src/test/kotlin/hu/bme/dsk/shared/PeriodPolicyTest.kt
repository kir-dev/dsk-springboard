package hu.bme.dsk.shared

import hu.bme.dsk.support.TestClock
import hu.bme.dsk.support.local
import hu.bme.dsk.support.testProperties
import org.junit.jupiter.api.Test
import org.junit.jupiter.api.assertThrows
import org.junit.jupiter.params.ParameterizedTest
import org.junit.jupiter.params.provider.CsvSource
import org.springframework.web.server.ResponseStatusException

class PeriodPolicyTest {

    private val clock = TestClock()
    private val policy = PeriodPolicy(testProperties(), clock)

    private fun period(start: String, end: String) = Period(local(start), local(end))

    /**
     * Tests: Valid periods between 08:00 and midnight, one per row below.
     * Expected: None of them throws an error.
     */
    @ParameterizedTest
    @CsvSource(
        // The first half hour of the day: valid.
        "2027-01-05T08:00, 2027-01-05T08:30",
        // The last half hour, midnight counts as the end of the day: valid.
        "2027-01-05T23:30, 2027-01-06T00:00",
        // Several days, ending at the moment of opening: valid.
        "2027-01-05T10:30, 2027-01-09T08:00",
        // A whole day in summer time: valid.
        "2027-07-05T08:00, 2027-07-06T00:00",
    )
    fun `accepts half hours within the opening hours`(start: String, end: String) {
        policy.requireValid(period(start, end))
    }

    /**
     * Tests: Invalid periods, one per row below. The last column is the reason, shown when the test fails.
     * Expected: Every one of them is refused with an error.
     */
    @ParameterizedTest
    @CsvSource(
        // The end is the same as the start: refused.
        "2027-01-05T10:00, 2027-01-05T10:00, empty",
        // The end is before the start: refused.
        "2027-01-05T12:00, 2027-01-05T10:00, reversed",
        // Only full and half hours can be chosen: refused.
        "2027-01-05T10:15, 2027-01-05T11:00, start is not on a half hour",
        // 30 seconds past the full hour: refused.
        "2027-01-05T10:00, 2027-01-05T11:00:30, end has seconds",
        // Opening is at 08:00: refused.
        "2027-01-05T07:30, 2027-01-05T09:00, starts before opening",
        // Midnight is only valid as an end: refused.
        "2027-01-05T00:00, 2027-01-05T09:00, starts at midnight",
        // Closing is at midnight: refused.
        "2027-01-05T20:00, 2027-01-06T00:30, ends after closing",
        // It ends before 08:00 on the next day: refused.
        "2027-01-05T20:00, 2027-01-06T07:30, ends before opening",
    )
    fun `rejects everything else`(start: String, end: String, reason: String) {
        assertThrows<ResponseStatusException>(reason) { policy.requireValid(period(start, end)) }
    }

    /**
     * Tests: The "one day ahead" rule right before and after midnight.
     * Expected: At 23:59 the next morning is fine but the same evening is refused. At 00:30 the day that has
     * just begun is refused, although it is still the previous day in UTC.
     */
    @Test
    fun `one day ahead means the next calendar day in Budapest`() {
        clock.now = local("2027-01-04T23:59")
        policy.requireOneDayAhead(period("2027-01-05T08:00", "2027-01-05T09:00"))
        assertThrows<ResponseStatusException> {
            policy.requireOneDayAhead(period("2027-01-04T23:30", "2027-01-05T00:00"))
        }

        // Still the 4th in UTC, but already the 5th in Budapest.
        clock.now = local("2027-01-05T00:30")
        assertThrows<ResponseStatusException> {
            policy.requireOneDayAhead(period("2027-01-05T10:00", "2027-01-05T11:00"))
        }
    }
}
