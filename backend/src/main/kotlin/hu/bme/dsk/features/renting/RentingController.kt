package hu.bme.dsk.features.renting

import hu.bme.dsk.features.equipment.EquipmentDto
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
import java.time.Instant
import java.util.UUID

/** Always works with the rentings of the logged in user. */
@RestController
@Tag(name = "Rentings")
@RequestMapping("/api/rentings")
class RentingController(private val rentingService: RentingService) {

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    @Operation(summary = "Request one or more kinds of equipment for a period")
    fun createRenting(@Valid @RequestBody dto: CreateRentingDto): RentingDto = rentingService.create(dto)

    @GetMapping("/mine")
    @Operation(summary = "Own rentings including past ones, latest first")
    fun getOwnRentings(
        @RequestParam(defaultValue = "0") page: Int,
        @RequestParam(defaultValue = "10") size: Int,
    ): PageResponse<RentingDto> = rentingService.findOwn(page, size)

    @PostMapping("/{rentingId}/cancel")
    @Operation(summary = "Take back an own request until the items are handed over")
    fun cancelRenting(@PathVariable rentingId: UUID): RentingDto = rentingService.cancelOwn(rentingId)

    @GetMapping("/availability")
    @Operation(summary = "Check the items of a cart again; items that no longer exist are left out")
    fun getAvailability(
        @RequestParam equipmentIds: Set<UUID>,
        @RequestParam start: Instant,
        @RequestParam end: Instant,
    ): List<EquipmentDto> = rentingService.checkAvailability(equipmentIds, Period(start, end))
}
