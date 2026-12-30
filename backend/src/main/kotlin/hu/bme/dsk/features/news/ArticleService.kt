package hu.bme.dsk.features.news

import hu.bme.dsk.features.eventlog.EventCategory
import hu.bme.dsk.features.eventlog.EventLogService
import hu.bme.dsk.security.access.CurrentUserService
import hu.bme.dsk.shared.PageResponse
import hu.bme.dsk.shared.errors.notFound
import hu.bme.dsk.shared.pageRequest
import org.springframework.data.domain.Sort
import org.springframework.data.repository.findByIdOrNull
import org.springframework.stereotype.Service
import org.springframework.transaction.annotation.Transactional
import java.time.Clock
import java.util.UUID

@Service
class ArticleService(
    private val articleRepository: ArticleRepository,
    private val currentUserService: CurrentUserService,
    private val eventLogService: EventLogService,
    private val clock: Clock,
) {

    @Transactional(readOnly = true)
    fun findNewest(page: Int, size: Int): PageResponse<ArticleDto> = PageResponse.of(
        articleRepository.findAll(pageRequest(page, size, Sort.by("createdAt").descending())),
        ::ArticleDto,
    )

    @Transactional(readOnly = true)
    fun find(id: UUID): ArticleDto = ArticleDto(require(id))

    @Transactional
    fun create(dto: SaveArticleDto): ArticleDto {
        val author = currentUserService.requireUser()
        val article = articleRepository.save(
            ArticleEntity(author, dto.title.trim(), dto.content.trim(), clock.instant()),
        )
        eventLogService.recordManaged(author, EventCategory.NEWS, "Új hír: ${article.title}")
        return ArticleDto(article)
    }

    @Transactional
    fun update(id: UUID, dto: SaveArticleDto): ArticleDto {
        val article = require(id)
        article.title = dto.title.trim()
        article.content = dto.content.trim()
        article.editedAt = clock.instant()
        record("Módosított hír: ${article.title}")
        return ArticleDto(article)
    }

    @Transactional
    fun delete(id: UUID) {
        val article = require(id)
        articleRepository.delete(article)
        record("Törölt hír: ${article.title}")
    }

    private fun require(id: UUID) = articleRepository.findByIdOrNull(id) ?: throw notFound("A hír nem található.")

    private fun record(message: String) =
        eventLogService.recordManaged(currentUserService.requireUser(), EventCategory.NEWS, message)
}
