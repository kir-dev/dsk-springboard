package hu.bme.dsk.features.gymbooking

import hu.bme.dsk.features.users.UserEntity
import hu.bme.dsk.shared.BaseEntity
import hu.bme.dsk.shared.Period
import jakarta.persistence.Entity
import jakarta.persistence.EnumType
import jakarta.persistence.Enumerated
import jakarta.persistence.FetchType
import jakarta.persistence.JoinColumn
import jakarta.persistence.ManyToOne
import jakarta.persistence.Table
import java.time.Instant

@Entity
@Table(name = "gym_reservations")
class ReservationEntity(
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "creating_user_id")
    val creatingUser: UserEntity,

    /** Public, unlike the user. */
    var title: String,

    var startTime: Instant,

    var endTime: Instant,

    @Enumerated(EnumType.STRING)
    var status: ReservationStatus = ReservationStatus.BOOKED,

    val createdAt: Instant = Instant.now(),
) : BaseEntity() {

    var period: Period
        get() = Period(startTime, endTime)
        set(value) {
            startTime = value.start
            endTime = value.end
        }

    /** Users can cancel their own booking until it starts. */
    fun isCancellableByOwner(now: Instant): Boolean = status == ReservationStatus.BOOKED && now < startTime

    /** Managers can step in until it ends; after that it is history. */
    fun isEditableByManager(now: Instant): Boolean = status == ReservationStatus.BOOKED && now < endTime
}
