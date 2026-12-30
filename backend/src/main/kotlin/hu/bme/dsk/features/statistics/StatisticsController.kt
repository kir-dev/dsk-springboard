package hu.bme.dsk.features.statistics

import hu.bme.dsk.security.access.AdminOnly
import hu.bme.dsk.shared.config.DskProperties
import io.swagger.v3.oas.annotations.Operation
import io.swagger.v3.oas.annotations.tags.Tag
import org.springframework.web.bind.annotation.GetMapping
import org.springframework.web.bind.annotation.RequestMapping
import org.springframework.web.bind.annotation.RestController

/** [dashboardUrl] is null until the site has an account at Plausible. */
data class StatisticsDto(val dashboardUrl: String?)

@AdminOnly
@RestController
@Tag(name = "Statistics")
@RequestMapping("/api/admin/statistics")
class StatisticsController(private val properties: DskProperties) {

    /** Comes from here and not from the frontend, because anybody could read it there, and a shared link is a key. */
    @GetMapping
    @Operation(summary = "Where the visitor statistics can be seen")
    fun getStatistics() = StatisticsDto(properties.statisticsUrl.ifBlank { null })
}
