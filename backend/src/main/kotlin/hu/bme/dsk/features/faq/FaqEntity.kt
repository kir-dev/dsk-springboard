package hu.bme.dsk.features.faq

import hu.bme.dsk.shared.BaseEntity
import jakarta.persistence.Entity
import jakarta.persistence.Table

@Entity
@Table(name = "faqs")
class FaqEntity(
    var question: String,

    var answer: String,

    /** Smaller comes first. */
    var position: Int,
) : BaseEntity()
