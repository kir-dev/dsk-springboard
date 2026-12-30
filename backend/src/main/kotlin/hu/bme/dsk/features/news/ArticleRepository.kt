package hu.bme.dsk.features.news

import org.springframework.data.jpa.repository.JpaRepository
import java.util.UUID

interface ArticleRepository : JpaRepository<ArticleEntity, UUID>
