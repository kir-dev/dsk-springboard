package hu.bme.dsk.features.renting

import hu.bme.dsk.features.renting.EquipmentAvailabilityService.Companion.peak
import hu.bme.dsk.features.renting.EquipmentAvailabilityService.Reservation
import hu.bme.dsk.features.renting.RentingStatus.ACCEPTED
import hu.bme.dsk.features.renting.RentingStatus.CANCELLED
import hu.bme.dsk.features.renting.RentingStatus.ISSUED
import hu.bme.dsk.features.renting.RentingStatus.REJECTED
import hu.bme.dsk.features.renting.RentingStatus.REQUESTED
import hu.bme.dsk.features.renting.RentingStatus.RETURNED
import hu.bme.dsk.shared.Period
import hu.bme.dsk.support.local
import org.junit.jupiter.api.Test
import kotlin.test.assertEquals

class RentingRulesTest {

    /**
     * Tests: The steps a manager can take from each renting status.
     * Expected: REQUESTED to ACCEPTED or REJECTED, ACCEPTED to ISSUED or CANCELLED, ISSUED to RETURNED, and
     * nothing from the other three.
     */
    @Test
    fun `managers can only take the planned steps`() {
        val steps = RentingStatus.entries.associateWith { it.managerSteps }
        assertEquals(
            mapOf(
                REQUESTED to setOf(ACCEPTED, REJECTED),
                ACCEPTED to setOf(ISSUED, CANCELLED),
                REJECTED to emptySet(),
                ISSUED to setOf(RETURNED),
                RETURNED to emptySet(),
                CANCELLED to emptySet(),
            ),
            steps,
        )
    }

    /**
     * Tests: The statuses in which a user can take the renting back.
     * Expected: Only REQUESTED and ACCEPTED.
     */
    @Test
    fun `users can cancel until the items are handed over`() {
        assertEquals(listOf(REQUESTED, ACCEPTED), RentingStatus.entries.filter { it.cancellable })
    }

    /**
     * Tests: The statuses that count against the stock.
     * Expected: REQUESTED, ACCEPTED and ISSUED, so already a request reserves its items.
     */
    @Test
    fun `requested, accepted and issued rentings reserve their items`() {
        assertEquals(setOf(REQUESTED, ACCEPTED, ISSUED), RentingStatus.LIVE)
    }

    /**
     * Tests: The highest number of pieces reserved at once: without reservations, with two touching ones, and
     * with overlapping ones.
     * Expected: 0, then the larger one (3), then the sum of the two overlapping ones (5).
     */
    @Test
    fun `the peak only adds up reservations of the same moment`() {
        fun reservation(from: Int, to: Int, count: Int) =
            Reservation(Period(local("2027-01-05T%02d:00".format(from)), local("2027-01-05T%02d:00".format(to))), count)

        assertEquals(0, peak(emptyList()))
        assertEquals(3, peak(listOf(reservation(8, 10, 2), reservation(10, 12, 3))))
        assertEquals(5, peak(listOf(reservation(8, 11, 2), reservation(10, 12, 3), reservation(12, 13, 4))))
    }
}
