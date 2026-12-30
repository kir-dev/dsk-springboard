package hu.bme.dsk.features.renting

import hu.bme.dsk.features.users.UserEntity
import hu.bme.dsk.shared.BaseEntity
import hu.bme.dsk.shared.Period
import jakarta.persistence.CascadeType
import jakarta.persistence.Entity
import jakarta.persistence.EnumType
import jakarta.persistence.Enumerated
import jakarta.persistence.FetchType
import jakarta.persistence.JoinColumn
import jakarta.persistence.ManyToOne
import jakarta.persistence.OneToMany
import jakarta.persistence.Table
import java.time.Instant

@Entity
@Table(name = "rentings")
class RentingEntity(
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "creating_user_id")
    val creatingUser: UserEntity,

    val startTime: Instant,

    val endTime: Instant,

    @Enumerated(EnumType.STRING)
    var status: RentingStatus = RentingStatus.REQUESTED,

    val createdAt: Instant = Instant.now(),
) : BaseEntity() {

    @OneToMany(mappedBy = "renting", cascade = [CascadeType.ALL], orphanRemoval = true)
    val items: MutableList<RentingItemEntity> = mutableListOf()

    /** The manager who handed over the items. */
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "issuing_user_id")
    var issuingUser: UserEntity? = null

    var issuedAt: Instant? = null

    /** The manager who took the items back. */
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "returning_user_id")
    var returningUser: UserEntity? = null

    var returnedAt: Instant? = null

    val period: Period
        get() = Period(startTime, endTime)

    /** Used in the event log, for example "Focilabda 3 db, Sátor 1 db". */
    val itemSummary: String
        get() = items.joinToString { "${it.equipment.name} ${it.count} db" }

    fun isOverdue(now: Instant): Boolean = status == RentingStatus.ISSUED && endTime <= now
}
