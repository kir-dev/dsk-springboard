package hu.bme.dsk.features.eventlog

import hu.bme.dsk.shared.PageResponse
import io.swagger.v3.oas.annotations.Operation
import io.swagger.v3.oas.annotations.tags.Tag
import org.springframework.web.bind.annotation.GetMapping
import org.springframework.web.bind.annotation.RequestMapping
import org.springframework.web.bind.annotation.RequestParam
import org.springframework.web.bind.annotation.RestController
import java.time.LocalDate

/** Open to every logged in user, [EventLogService.findVisible] decides who sees what. */
@RestController
@Tag(name = "Event log")
@RequestMapping("/api/logs")
class EventLogController(private val eventLogService: EventLogService) {

    @GetMapping
    @Operation(
        summary = "Own events, plus the managed areas for managers and everything for admins, newest first",
        description = "Everybody can filter by day. The filters q (name or e-mail) and category are only for managers.",
    )
    fun getLogs(
        @RequestParam(required = false) q: String?,
        @RequestParam(defaultValue = "") category: Set<EventCategory>,
        @RequestParam(required = false) from: LocalDate?,
        @RequestParam(required = false) to: LocalDate?,
        @RequestParam(defaultValue = "0") page: Int,
        @RequestParam(defaultValue = "20") size: Int,
    ): PageResponse<EventLogDto> = eventLogService.findVisible(EventLogFilter(q, category, from, to), page, size)
}
