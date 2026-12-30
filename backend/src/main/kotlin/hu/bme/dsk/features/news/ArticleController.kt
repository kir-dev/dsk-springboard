package hu.bme.dsk.features.news

import hu.bme.dsk.security.access.BloggerOnly
import hu.bme.dsk.shared.PageResponse
import io.swagger.v3.oas.annotations.Operation
import io.swagger.v3.oas.annotations.tags.Tag
import jakarta.validation.Valid
import org.springframework.http.HttpStatus
import org.springframework.web.bind.annotation.DeleteMapping
import org.springframework.web.bind.annotation.GetMapping
import org.springframework.web.bind.annotation.PathVariable
import org.springframework.web.bind.annotation.PostMapping
import org.springframework.web.bind.annotation.PutMapping
import org.springframework.web.bind.annotation.RequestBody
import org.springframework.web.bind.annotation.RequestMapping
import org.springframework.web.bind.annotation.RequestParam
import org.springframework.web.bind.annotation.ResponseStatus
import org.springframework.web.bind.annotation.RestController
import java.util.UUID

@RestController
@Tag(name = "News")
@RequestMapping("/api/news")
class ArticleController(private val articleService: ArticleService) {

    @GetMapping
    @Operation(summary = "News feed, newest first")
    fun getArticles(
        @RequestParam(defaultValue = "0") page: Int,
        @RequestParam(defaultValue = "10") size: Int,
    ): PageResponse<ArticleDto> = articleService.findNewest(page, size)

    @GetMapping("/{articleId}")
    fun getArticle(@PathVariable articleId: UUID): ArticleDto = articleService.find(articleId)

    @BloggerOnly
    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    fun createArticle(@Valid @RequestBody dto: SaveArticleDto): ArticleDto = articleService.create(dto)

    @BloggerOnly
    @PutMapping("/{articleId}")
    fun updateArticle(@PathVariable articleId: UUID, @Valid @RequestBody dto: SaveArticleDto): ArticleDto =
        articleService.update(articleId, dto)

    @BloggerOnly
    @DeleteMapping("/{articleId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    fun deleteArticle(@PathVariable articleId: UUID) = articleService.delete(articleId)
}
