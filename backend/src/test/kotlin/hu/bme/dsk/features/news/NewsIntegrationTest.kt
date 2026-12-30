package hu.bme.dsk.features.news

import hu.bme.dsk.features.users.UserRole
import hu.bme.dsk.support.IntegrationTest
import hu.bme.dsk.support.exactly
import org.junit.jupiter.api.Test
import org.springframework.beans.factory.annotation.Autowired
import java.time.Duration
import kotlin.test.assertEquals

class NewsIntegrationTest : IntegrationTest() {

    @Autowired private lateinit var articleRepository: ArticleRepository

    /**
     * Tests: Three articles, read by a guest two per page.
     * Expected: The two newest on the first page, the oldest on the second. Spaces around the title are gone,
     * the name of the author is there but the e-mail address is not, and nothing is marked as edited.
     */
    @Test
    fun `guests see the newest articles first, page by page, with the name of the author`() {
        val blogger = createUser("Hanna", UserRole.BLOGGER)
        for (title in listOf("Első", "Második", "Harmadik")) {
            post("/api/news", blogger, """{"title": " $title ", "content": "Szöveg"}""")
                .andExpect { status { isCreated() } }
            clock.now += Duration.ofMinutes(1)
        }

        val body = get("/api/news?size=2").andExpect {
            status { isOk() }
            jsonPath("$.items[*].title") { value(exactly("Harmadik", "Második")) }
            jsonPath("$.totalPages") { value(2) }
            jsonPath("$.items[*].authorName") { value(exactly("Hanna", "Hanna")) }
            jsonPath("$.items[0].editedAt") { value(null) }
        }.andReturn().response.contentAsString
        assertEquals(false, blogger.email!! in body)
        get("/api/news?size=2&page=1").andExpect { jsonPath("$.items[*].title") { value(exactly("Első")) } }
    }

    /**
     * Tests: Another blogger changes an article an hour later and then deletes it.
     * Expected: The new title and the time of the change are visible, the author and the time of publishing stay.
     * Then the article is 404 with a Hungarian message, and both steps are logged.
     */
    @Test
    fun `bloggers can edit and delete, and it is logged`() {
        val blogger = createUser("Hanna", UserRole.BLOGGER)
        val author = createUser("Hugó", UserRole.BLOGGER)
        val published = clock.now
        val article = articleRepository.save(ArticleEntity(author, "Régi", "Szöveg", published))
        val url = "/api/news/${article.id}"

        clock.now += Duration.ofHours(1)
        put(url, blogger, """{"title": "Új", "content": "Más"}""").andExpect { status { isOk() } }
        get(url).andExpect {
            jsonPath("$.title") { value("Új") }
            jsonPath("$.authorName") { value("Hugó") }
            jsonPath("$.createdAt") { value(published.toString()) }
            jsonPath("$.editedAt") { value(clock.now.toString()) }
        }
        delete(url, blogger).andExpect { status { isNoContent() } }
        get(url).andExpect {
            status { isNotFound() }
            jsonPath("$.detail") { value("A hír nem található.") }
        }
        assertEquals(setOf("Módosított hír: Új", "Törölt hír: Új"), eventMessages().toSet())
    }

    /**
     * Tests: An article without a title, incomplete or unreadable requests, an invalid id, and extreme paging
     * values.
     * Expected: 400 with a message at the title only, 4xx for the unreadable ones, 400 for the id. The
     * extreme paging is corrected to at most 50 per page.
     */
    @Test
    fun `invalid input is explained field by field`() {
        val blogger = createUser("Hanna", UserRole.BLOGGER)
        post("/api/news", blogger, """{"title": " ", "content": "Szöveg"}""").andExpect {
            status { isBadRequest() }
            jsonPath("$.fieldErrors.title") { value("A cím megadása kötelező.") }
            jsonPath("$.fieldErrors.content") { doesNotExist() }
        }
        for (json in listOf("""{"title": "Cím"}""", "not json", null)) {
            post("/api/news", blogger, json).andExpect { status { is4xxClientError() } }
        }
        get("/api/news/not-an-id").andExpect {
            status { isBadRequest() }
            jsonPath("$.detail") { value("Érvénytelen kérés.") }
        }
        get("/api/news?page=-5&size=100000").andExpect {
            status { isOk() }
            jsonPath("$.size") { value(50) }
        }
    }
}
