package hu.bme.dsk.features.gymbooking

import hu.bme.dsk.security.access.GymManagerOnly
import hu.bme.dsk.shared.PageResponse
import hu.bme.dsk.shared.Period
import io.swagger.v3.oas.annotations.Operation
import io.swagger.v3.oas.annotations.tags.Tag
import jakarta.validation.Valid
import org.springframework.web.bind.annotation.GetMapping
import org.springframework.web.bind.annotation.PathVariable
import org.springframework.web.bind.annotation.PostMapping
import org.springframework.web.bind.annotation.PutMapping
import org.springframework.web.bind.annotation.RequestBody
import org.springframework.web.bind.annotation.RequestMapping
import org.springframework.web.bind.annotation.RequestParam
import org.springframework.web.bind.annotation.RestController
import java.util.UUID

@GymManagerOnly
@RestController
@Tag(name = "Gym reservation management")
@RequestMapping("/api/admin/gym-reservations")
class ReservationManagementController(private val reservationService: ReservationService) {

    @GetMapping
    @Operation(summary = "Bookings of everybody including past ones, latest first")
    fun getReservations(
        @RequestParam(required = false) status: ReservationStatus?,
        @RequestParam(required = false) q: String?,
        @RequestParam(defaultValue = "0") page: Int,
        @RequestParam(defaultValue = "20") size: Int,
    ): PageResponse<ManagedReservationDto> = reservationService.findAll(status, q, page, size)

    @PutMapping("/{reservationId}")
    @Operation(summary = "Move a booking to another free slot, or change its title")
    fun updateReservation(
        @PathVariable reservationId: UUID,
        @Valid @RequestBody dto: SaveReservationDto,
    ): ManagedReservationDto = reservationService.update(reservationId, dto.title, Period(dto.startTime, dto.endTime))

    @PostMapping("/{reservationId}/cancel")
    @Operation(summary = "Cancel any booking until it ends")
    fun cancelReservation(@PathVariable reservationId: UUID): ManagedReservationDto =
        reservationService.cancelAny(reservationId)
}
