package hu.bme.dsk.features.renting

import hu.bme.dsk.features.users.UserContactDto
import hu.bme.dsk.shared.storage.ImageStorageService
import jakarta.validation.Valid
import jakarta.validation.constraints.Max
import jakarta.validation.constraints.Min
import jakarta.validation.constraints.NotEmpty
import jakarta.validation.constraints.Size
import java.time.Instant
import java.util.UUID

data class RentingItemDto(
    val equipmentId: UUID,
    val name: String,
    val thumbnailUrl: String?,
    val count: Int,
) {
    constructor(item: RentingItemEntity) : this(
        equipmentId = item.equipment.id,
        name = item.equipment.name,
        thumbnailUrl = item.equipment.image?.let { ImageStorageService.url(ImageStorageService.smallName(it)) },
        count = item.count,
    )
}

/** A renting as its own user sees it. */
data class RentingDto(
    val id: UUID,
    val startTime: Instant,
    val endTime: Instant,
    val status: RentingStatus,
    val createdAt: Instant,
    val items: List<RentingItemDto>,
    val overdue: Boolean,
    val cancellable: Boolean,
) {
    constructor(renting: RentingEntity, now: Instant) : this(
        id = renting.id,
        startTime = renting.startTime,
        endTime = renting.endTime,
        status = renting.status,
        createdAt = renting.createdAt,
        items = renting.items.map(::RentingItemDto).sortedBy { it.name },
        overdue = renting.isOverdue(now),
        cancellable = renting.status.cancellable,
    )
}

/** A renting as a manager sees it. */
data class ManagedRentingDto(
    val renting: RentingDto,
    val user: UserContactDto,
    val issuedBy: UserContactDto?,
    val issuedAt: Instant?,
    val returnedBy: UserContactDto?,
    val returnedAt: Instant?,
    /** The statuses it can be moved to. */
    val nextSteps: Set<RentingStatus>,
) {
    constructor(renting: RentingEntity, now: Instant) : this(
        renting = RentingDto(renting, now),
        user = UserContactDto(renting.creatingUser),
        issuedBy = renting.issuingUser?.let(::UserContactDto),
        issuedAt = renting.issuedAt,
        returnedBy = renting.returningUser?.let(::UserContactDto),
        returnedAt = renting.returnedAt,
        nextSteps = renting.status.managerSteps,
    )
}

data class CreateRentingItemDto(
    val equipmentId: UUID,

    @field:Min(1, message = "Legalább 1 darabot kell kérni.")
    @field:Max(10_000, message = "Legfeljebb 10 000 darab kérhető.")
    val count: Int,
)

data class CreateRentingDto(
    val startTime: Instant,
    val endTime: Instant,

    @field:NotEmpty(message = "Legalább egy sportszert ki kell választani.")
    @field:Size(max = 100, message = "Egyszerre legfeljebb 100 féle sportszer bérelhető.")
    val items: List<@Valid CreateRentingItemDto>,
)

data class UpdateRentingStatusDto(val status: RentingStatus)
