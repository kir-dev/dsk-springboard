package hu.bme.dsk.features.faq

import jakarta.validation.constraints.NotBlank
import jakarta.validation.constraints.Size
import java.util.UUID

data class FaqDto(val id: UUID, val question: String, val answer: String) {
    constructor(faq: FaqEntity) : this(faq.id, faq.question, faq.answer)
}

data class SaveFaqDto(
    @field:NotBlank(message = "A kérdés megadása kötelező.")
    @field:Size(max = 300, message = "A kérdés legfeljebb 300 karakter lehet.")
    val question: String,

    @field:NotBlank(message = "A válasz megadása kötelező.")
    @field:Size(max = 5_000, message = "A válasz legfeljebb 5000 karakter lehet.")
    val answer: String,
)

/** The ids of all questions in their new order. */
data class ReorderFaqDto(val ids: List<UUID>)
