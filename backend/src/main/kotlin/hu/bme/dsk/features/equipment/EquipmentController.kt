package hu.bme.dsk.features.equipment

import hu.bme.dsk.security.access.EquipmentManagerOnly
import hu.bme.dsk.shared.PageResponse
import hu.bme.dsk.shared.Period
import hu.bme.dsk.shared.PeriodPolicy
import hu.bme.dsk.shared.errors.badRequest
import io.swagger.v3.oas.annotations.Operation
import io.swagger.v3.oas.annotations.tags.Tag
import jakarta.validation.Valid
import org.springframework.http.HttpStatus
import org.springframework.http.MediaType
import org.springframework.web.bind.annotation.DeleteMapping
import org.springframework.web.bind.annotation.GetMapping
import org.springframework.web.bind.annotation.PathVariable
import org.springframework.web.bind.annotation.PostMapping
import org.springframework.web.bind.annotation.PutMapping
import org.springframework.web.bind.annotation.RequestBody
import org.springframework.web.bind.annotation.RequestMapping
import org.springframework.web.bind.annotation.RequestParam
import org.springframework.web.bind.annotation.RequestPart
import org.springframework.web.bind.annotation.ResponseStatus
import org.springframework.web.bind.annotation.RestController
import org.springframework.web.multipart.MultipartFile
import java.time.Instant
import java.util.UUID

@RestController
@Tag(name = "Equipment")
@RequestMapping("/api/equipments")
class EquipmentController(
    private val equipmentService: EquipmentService,
    private val equipmentImageService: EquipmentImageService,
    private val periodPolicy: PeriodPolicy,
) {

    @GetMapping
    @Operation(summary = "Search the equipment; with start and end it also tells how many pieces are free")
    fun getEquipments(
        @RequestParam(required = false) q: String?,
        @RequestParam(required = false) sportId: UUID?,
        @RequestParam(defaultValue = "NAME_ASC") sort: EquipmentSort,
        @RequestParam(required = false) start: Instant?,
        @RequestParam(required = false) end: Instant?,
        @RequestParam(defaultValue = "0") page: Int,
        @RequestParam(defaultValue = "12") size: Int,
    ): PageResponse<EquipmentDto> {
        val period = when {
            start != null && end != null -> Period(start, end).also(periodPolicy::requireValid)
            start == null && end == null -> null
            else -> throw badRequest("Az időszak kezdetét és végét együtt kell megadni.")
        }
        return equipmentService.search(q, sportId, sort, period, page, size)
    }

    @GetMapping("/{equipmentId}")
    fun getEquipment(@PathVariable equipmentId: UUID): EquipmentDto = equipmentService.find(equipmentId)

    @EquipmentManagerOnly
    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    fun createEquipment(@Valid @RequestBody dto: SaveEquipmentDto): EquipmentDto = equipmentService.create(dto)

    @EquipmentManagerOnly
    @PutMapping("/{equipmentId}")
    fun updateEquipment(@PathVariable equipmentId: UUID, @Valid @RequestBody dto: SaveEquipmentDto): EquipmentDto =
        equipmentService.update(equipmentId, dto)

    @EquipmentManagerOnly
    @DeleteMapping("/{equipmentId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Operation(summary = "Delete equipment that is not part of a live renting; past rentings keep showing it")
    fun deleteEquipment(@PathVariable equipmentId: UUID) = equipmentService.delete(equipmentId)

    @EquipmentManagerOnly
    @PutMapping("/{equipmentId}/image", consumes = [MediaType.MULTIPART_FORM_DATA_VALUE])
    @Operation(summary = "Upload or replace the image (JPEG or PNG, at most 5 MB)")
    fun uploadImage(@PathVariable equipmentId: UUID, @RequestPart file: MultipartFile): EquipmentDto =
        equipmentImageService.replace(equipmentId, file.bytes)

    @EquipmentManagerOnly
    @DeleteMapping("/{equipmentId}/image")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    fun deleteImage(@PathVariable equipmentId: UUID) = equipmentImageService.remove(equipmentId)
}
