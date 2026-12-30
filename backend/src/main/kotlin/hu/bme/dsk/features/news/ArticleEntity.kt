package hu.bme.dsk.features.news

import hu.bme.dsk.features.users.UserEntity
import hu.bme.dsk.shared.BaseEntity
import jakarta.persistence.Entity
import jakarta.persistence.FetchType
import jakarta.persistence.JoinColumn
import jakarta.persistence.ManyToOne
import jakarta.persistence.Table
import java.time.Instant

@Entity
@Table(name = "articles")
class ArticleEntity(
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "author_id")
    val author: UserEntity,

    var title: String,

    var content: String,

    val createdAt: Instant = Instant.now(),

    var editedAt: Instant? = null,
) : BaseEntity()
