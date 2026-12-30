package hu.bme.dsk.features.renting

import hu.bme.dsk.security.access.EquipmentManagerOnly
import hu.bme.dsk.shared.PageResponse
import io.swagger.v3.oas.annotations.Operation
import io.swagger.v3.oas.annotations.tags.Tag
import org.springframework.web.bind.annotation.GetMapping
import org.springframework.web.bind.annotation.PatchMapping
import org.springframework.web.bind.annotation.PathVariable
import org.springframework.web.bind.annotation.RequestBody
import org.springframework.web.bind.annotation.RequestMapping
import org.springframework.web.bind.annotation.RequestParam
import org.springframework.web.bind.annotation.RestController
import java.util.UUID

@EquipmentManagerOnly
@RestController
@Tag(name = "Renting management")
@RequestMapping("/api/admin/rentings")
class RentingManagementController(private val rentingManagementService: RentingManagementService) {

    @GetMapping
    @Operation(summary = "Rentings of everybody including past ones, latest first")
    fun getRentings(
        @RequestParam(defaultValue = "") status: Set<RentingStatus>,
        @RequestParam(required = false) q: String?,
        @RequestParam(defaultValue = "0") page: Int,
        @RequestParam(defaultValue = "20") size: Int,
    ): PageResponse<ManagedRentingDto> = rentingManagementService.findAll(status, q, page, size)

    @PatchMapping("/{rentingId}/status")
    @Operation(summary = "Accept, reject, cancel, hand over or take back a renting")
    fun updateStatus(@PathVariable rentingId: UUID, @RequestBody dto: UpdateRentingStatusDto): ManagedRentingDto =
        rentingManagementService.updateStatus(rentingId, dto.status)
}
