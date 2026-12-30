package hu.bme.dsk.features.equipment

import hu.bme.dsk.security.access.EquipmentManagerOnly
import io.swagger.v3.oas.annotations.Operation
import io.swagger.v3.oas.annotations.tags.Tag
import jakarta.validation.Valid
import org.springframework.http.HttpStatus
import org.springframework.web.bind.annotation.DeleteMapping
import org.springframework.web.bind.annotation.GetMapping
import org.springframework.web.bind.annotation.PathVariable
import org.springframework.web.bind.annotation.PostMapping
import org.springframework.web.bind.annotation.PutMapping
import org.springframework.web.bind.annotation.RequestBody
import org.springframework.web.bind.annotation.RequestMapping
import org.springframework.web.bind.annotation.ResponseStatus
import org.springframework.web.bind.annotation.RestController
import java.util.UUID

@RestController
@Tag(name = "Sports")
@RequestMapping("/api/sports")
class SportController(private val sportService: SportService) {

    @GetMapping
    fun getSports(): List<SportDto> = sportService.findAll()

    @EquipmentManagerOnly
    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    fun createSport(@Valid @RequestBody dto: SaveSportDto): SportDto = sportService.create(dto)

    @EquipmentManagerOnly
    @PutMapping("/{sportId}")
    fun updateSport(@PathVariable sportId: UUID, @Valid @RequestBody dto: SaveSportDto): SportDto =
        sportService.update(sportId, dto)

    @EquipmentManagerOnly
    @DeleteMapping("/{sportId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Operation(summary = "Delete a sport that has no equipment")
    fun deleteSport(@PathVariable sportId: UUID) = sportService.delete(sportId)
}
