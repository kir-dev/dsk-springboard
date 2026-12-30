package hu.bme.dsk.features.renting

import hu.bme.dsk.features.equipment.EquipmentEntity
import hu.bme.dsk.shared.BaseEntity
import jakarta.persistence.Entity
import jakarta.persistence.FetchType
import jakarta.persistence.JoinColumn
import jakarta.persistence.ManyToOne
import jakarta.persistence.Table

/** Some pieces of one kind of equipment within a renting. */
@Entity
@Table(name = "renting_items")
class RentingItemEntity(
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "renting_id")
    val renting: RentingEntity,

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "equipment_id")
    val equipment: EquipmentEntity,

    val count: Int,
) : BaseEntity()
