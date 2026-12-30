package hu.bme.dsk.features.news

import jakarta.validation.constraints.NotBlank
import jakarta.validation.constraints.Size
import java.time.Instant
import java.util.UUID

/** Public, so it does not say who wrote the article. */
data class ArticleDto(
    val id: UUID,
    val title: String,
    val content: String,
    val createdAt: Instant,
) {
    constructor(article: ArticleEntity) : this(article.id, article.title, article.content, article.createdAt)
}

data class SaveArticleDto(
    @field:NotBlank(message = "A cím megadása kötelező.")
    @field:Size(max = 200, message = "A cím legfeljebb 200 karakter lehet.")
    val title: String,

    @field:NotBlank(message = "A szöveg megadása kötelező.")
    @field:Size(max = 20_000, message = "A szöveg legfeljebb 20 000 karakter lehet.")
    val content: String,
)
