package hu.bme.dsk.features.gymbooking

import hu.bme.dsk.shared.Period
import hu.bme.dsk.shared.PeriodPolicy
import hu.bme.dsk.support.TestClock
import hu.bme.dsk.support.local
import hu.bme.dsk.support.testProperties
import org.junit.jupiter.api.Test
import org.junit.jupiter.api.assertThrows
import org.springframework.web.server.ResponseStatusException

/** Now is Monday, 2027-01-04 10:15. */
class ReservationPolicyTest {

    private val policy = ReservationPolicy(testProperties(), PeriodPolicy(testProperties(), TestClock()))

    private fun period(start: String, end: String) = Period(local(start), local(end))

    private fun rejects(period: Period, manager: Boolean) {
        assertThrows<ResponseStatusException> { policy.requireBookable(period, manager) }
    }

    /**
     * Tests: A booking for later today and one for tomorrow.
     * Expected: Today is refused for a user but allowed for a manager. Tomorrow is allowed for a user.
     */
    @Test
    fun `users book from the next day, managers from now on`() {
        val today = period("2027-01-04T10:30", "2027-01-04T12:00")
        rejects(today, manager = false)
        policy.requireBookable(today, manager = true)
        policy.requireBookable(period("2027-01-05T08:00", "2027-01-05T09:00"), manager = false)
    }

    /**
     * Tests: At 10:15 a manager books a slot that started at 10:00.
     * Expected: Refused.
     */
    @Test
    fun `not even managers can book the past`() {
        rejects(period("2027-01-04T10:00", "2027-01-04T12:00"), manager = true)
    }

    /**
     * Tests: A booking of exactly 4 hours and one of 4.5 hours.
     * Expected: 4 hours are allowed, 4.5 hours are refused for users and managers alike.
     */
    @Test
    fun `a booking lasts at most four hours`() {
        policy.requireBookable(period("2027-01-05T20:00", "2027-01-06T00:00"), manager = false)
        rejects(period("2027-01-05T10:00", "2027-01-05T14:30"), manager = false)
        rejects(period("2027-01-05T10:00", "2027-01-05T14:30"), manager = true)
    }

    /**
     * Tests: On 4 January a booking for the 18th, the last allowed day, and for the 19th.
     * Expected: The 18th is allowed, the 19th is refused for users and managers alike.
     */
    @Test
    fun `a booking is at most two weeks away`() {
        policy.requireBookable(period("2027-01-18T20:00", "2027-01-18T22:00"), manager = false)
        rejects(period("2027-01-19T08:00", "2027-01-19T09:00"), manager = false)
        rejects(period("2027-01-19T08:00", "2027-01-19T09:00"), manager = true)
    }

    /**
     * Tests: At 10:15 a manager changes bookings that have already started.
     * Expected: A later end is allowed. An earlier start is refused, and so is an end that has already
     * passed.
     */
    @Test
    fun `a running booking can be extended but not moved to the past`() {
        val running = period("2027-01-04T10:00", "2027-01-04T11:00")
        policy.requireMovable(from = running, to = period("2027-01-04T10:00", "2027-01-04T12:00"))
        assertThrows<ResponseStatusException> {
            policy.requireMovable(from = running, to = period("2027-01-04T09:00", "2027-01-04T12:00"))
        }
        assertThrows<ResponseStatusException> {
            policy.requireMovable(
                from = period("2027-01-04T09:00", "2027-01-04T11:00"),
                to = period("2027-01-04T09:00", "2027-01-04T10:00"),
            )
        }
    }
}
