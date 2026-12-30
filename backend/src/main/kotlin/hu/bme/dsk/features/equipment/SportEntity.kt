package hu.bme.dsk.features.equipment

import hu.bme.dsk.shared.BaseEntity
import jakarta.persistence.Entity
import jakarta.persistence.Table

@Entity
@Table(name = "sports")
class SportEntity(
    var name: String,

    /** Set instead of deleting the row, because archived equipment may still refer to it. */
    var archived: Boolean = false,
) : BaseEntity()
