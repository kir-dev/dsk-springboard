package hu.bme.dsk.features.statistics

import hu.bme.dsk.support.testProperties
import org.junit.jupiter.api.Test
import kotlin.test.assertEquals

class StatisticsControllerTest {

    private fun dashboardOf(setting: String) =
        StatisticsController(testProperties().copy(statisticsUrl = setting)).getStatistics().dashboardUrl

    /**
     * Tests: The setting is empty, then it contains the address of the statistics.
     * Expected: Null while there is nothing to show, then the address itself. AccessTest checks that only admins get it.
     */
    @Test
    fun `tells the address of the statistics only if there is one`() {
        assertEquals(null, dashboardOf(""))
        assertEquals("https://plausible.io/share/dsk?auth=key", dashboardOf("https://plausible.io/share/dsk?auth=key"))
    }
}
