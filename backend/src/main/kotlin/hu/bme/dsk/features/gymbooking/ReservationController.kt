package hu.bme.dsk.features.gymbooking

import hu.bme.dsk.shared.PageResponse
import hu.bme.dsk.shared.Period
import io.swagger.v3.oas.annotations.Operation
import io.swagger.v3.oas.annotations.tags.Tag
import jakarta.validation.Valid
import org.springframework.http.HttpStatus
import org.springframework.web.bind.annotation.GetMapping
import org.springframework.web.bind.annotation.PathVariable
import org.springframework.web.bind.annotation.PostMapping
import org.springframework.web.bind.annotation.RequestBody
import org.springframework.web.bind.annotation.RequestMapping
import org.springframework.web.bind.annotation.RequestParam
import org.springframework.web.bind.annotation.ResponseStatus
import org.springframework.web.bind.annotation.RestController
import java.time.LocalDate
import java.util.UUID

@RestController
@Tag(name = "Gym reservations")
@RequestMapping("/api/gym-reservations")
class ReservationController(private val reservationService: ReservationService) {

    @GetMapping("/calendar")
    @Operation(summary = "Taken slots of seven days and the booking rules, also for guests")
    fun getCalendar(@RequestParam from: LocalDate): GymCalendarDto = reservationService.getWeek(from)

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    @Operation(summary = "Book a free slot; valid at once")
    fun createReservation(@Valid @RequestBody dto: SaveReservationDto): ReservationDto =
        reservationService.book(dto.title, Period(dto.startTime, dto.endTime))

    @GetMapping("/mine")
    @Operation(summary = "Own bookings including past ones, latest first")
    fun getOwnReservations(
        @RequestParam(defaultValue = "0") page: Int,
        @RequestParam(defaultValue = "10") size: Int,
    ): PageResponse<ReservationDto> = reservationService.findOwn(page, size)

    @PostMapping("/{reservationId}/cancel")
    @Operation(summary = "Cancel an own booking until it starts")
    fun cancelReservation(@PathVariable reservationId: UUID): ReservationDto =
        reservationService.cancelOwn(reservationId)
}
