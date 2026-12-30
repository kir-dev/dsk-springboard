package hu.bme.dsk.features.gymbooking

import hu.bme.dsk.features.users.UserContactDto
import jakarta.validation.constraints.NotBlank
import jakarta.validation.constraints.Size
import java.time.Instant
import java.time.LocalDate
import java.time.LocalTime
import java.util.UUID

/** What the user may choose on the booking form. */
data class GymRulesDto(
    val openTime: LocalTime,
    /** 00:00 means the end of the day. */
    val closeTime: LocalTime,
    val stepMinutes: Long,
    val maxDurationMinutes: Long,
    val firstBookableDay: LocalDate,
    val lastBookableDay: LocalDate,
)

/** Guests see it as well, so the title is the only thing it tells about a booking of somebody else. */
data class GymSlotDto(
    val title: String,
    val startTime: Instant,
    val endTime: Instant,
    val own: Boolean,
    /** Only for own bookings and for managers. */
    val reservationId: UUID?,
    /** Only for managers. */
    val user: UserContactDto?,
)

/** The seven days starting with [from]. */
data class GymCalendarDto(
    val from: LocalDate,
    val rules: GymRulesDto,
    val slots: List<GymSlotDto>,
)

/** A booking as its own user sees it. */
data class ReservationDto(
    val id: UUID,
    val title: String,
    val startTime: Instant,
    val endTime: Instant,
    val status: ReservationStatus,
    val createdAt: Instant,
    val cancellable: Boolean,
) {
    constructor(reservation: ReservationEntity, now: Instant) : this(
        id = reservation.id,
        title = reservation.title,
        startTime = reservation.startTime,
        endTime = reservation.endTime,
        status = reservation.status,
        createdAt = reservation.createdAt,
        cancellable = reservation.isCancellableByOwner(now),
    )
}

/** A booking as a manager sees it. */
data class ManagedReservationDto(
    val reservation: ReservationDto,
    val user: UserContactDto,
    /** Whether a manager can still move or cancel it. */
    val editable: Boolean,
) {
    constructor(reservation: ReservationEntity, now: Instant) : this(
        reservation = ReservationDto(reservation, now),
        user = UserContactDto(reservation.creatingUser),
        editable = reservation.isEditableByManager(now),
    )
}

data class SaveReservationDto(
    @field:NotBlank(message = "A cím megadása kötelező.")
    @field:Size(max = 60, message = "A cím legfeljebb 60 karakter lehet.")
    val title: String,

    val startTime: Instant,

    val endTime: Instant,
)
