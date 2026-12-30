package hu.bme.dsk.features.equipment

import jakarta.validation.constraints.NotBlank
import jakarta.validation.constraints.Size
import java.util.UUID

data class SportDto(val id: UUID, val name: String) {
    constructor(sport: SportEntity) : this(sport.id, sport.name)
}

data class SaveSportDto(
    @field:NotBlank(message = "A név megadása kötelező.")
    @field:Size(max = 100, message = "A név legfeljebb 100 karakter lehet.")
    val name: String,
)
