package hu.bme.dsk.features.equipment

import hu.bme.dsk.shared.BaseEntity
import jakarta.persistence.Entity
import jakarta.persistence.FetchType
import jakarta.persistence.JoinColumn
import jakarta.persistence.ManyToOne
import jakarta.persistence.Table

@Entity
@Table(name = "equipments")
class EquipmentEntity(
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "sport_id")
    var sport: SportEntity,

    var name: String,

    var description: String,

    /**
     * How many pieces the club owns. How many of them are free depends on the period, so it is never stored, see
     * [hu.bme.dsk.features.renting.EquipmentAvailabilityService].
     */
    var count: Int,

    /** File name in [hu.bme.dsk.shared.storage.ImageStorageService]. */
    var image: String? = null,

    /** Set instead of deleting the row, because past rentings refer to it. */
    var archived: Boolean = false,
) : BaseEntity()
