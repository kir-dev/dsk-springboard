package hu.bme.dsk.features.equipment

import hu.bme.dsk.shared.storage.ImageStorageService
import jakarta.validation.constraints.Max
import jakarta.validation.constraints.Min
import jakarta.validation.constraints.NotBlank
import jakarta.validation.constraints.Size
import java.util.UUID

data class EquipmentDto(
    val id: UUID,
    val name: String,
    val description: String,
    val sport: SportDto,
    /** All pieces, regardless of rentings. */
    val count: Int,
    /** Free pieces in the requested period, or null if no period was given. */
    val availableCount: Int?,
    val imageUrl: String?,
    /** Small version for lists. */
    val thumbnailUrl: String?,
) {
    constructor(equipment: EquipmentEntity, availableCount: Int? = null) : this(
        id = equipment.id,
        name = equipment.name,
        description = equipment.description,
        sport = SportDto(equipment.sport),
        count = equipment.count,
        availableCount = availableCount,
        imageUrl = equipment.image?.let(ImageStorageService::url),
        thumbnailUrl = equipment.image?.let { ImageStorageService.url(ImageStorageService.smallName(it)) },
    )
}

data class SaveEquipmentDto(
    @field:NotBlank(message = "A név megadása kötelező.")
    @field:Size(max = 120, message = "A név legfeljebb 120 karakter lehet.")
    val name: String,

    @field:Size(max = 2_000, message = "A leírás legfeljebb 2000 karakter lehet.")
    val description: String,

    @field:Min(0, message = "A darabszám nem lehet negatív.")
    @field:Max(10_000, message = "A darabszám legfeljebb 10 000 lehet.")
    val count: Int,

    val sportId: UUID,
)

enum class EquipmentSort { NAME_ASC, NAME_DESC }
