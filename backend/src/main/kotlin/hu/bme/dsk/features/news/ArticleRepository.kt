package hu.bme.dsk.features.news

import org.springframework.data.domain.Page
import org.springframework.data.domain.Pageable
import org.springframework.data.jpa.repository.EntityGraph
import org.springframework.data.jpa.repository.JpaRepository
import java.util.UUID

interface ArticleRepository : JpaRepository<ArticleEntity, UUID> {

    /** Loads the authors together with the articles, because the feed shows their names. */
    @EntityGraph(attributePaths = ["author"])
    override fun findAll(pageable: Pageable): Page<ArticleEntity>
}
