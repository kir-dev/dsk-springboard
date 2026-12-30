package hu.bme.dsk.features.faq

import hu.bme.dsk.features.users.UserRole
import hu.bme.dsk.support.IntegrationTest
import hu.bme.dsk.support.exactly
import org.junit.jupiter.api.Test
import org.springframework.beans.factory.annotation.Autowired

class FaqIntegrationTest : IntegrationTest() {

    @Autowired private lateinit var faqRepository: FaqRepository

    /**
     * Tests: Creating three questions, then reordering them, changing one and deleting one.
     * Expected: New questions come last. Guests see the remaining ones in the new order with the new text.
     */
    @Test
    fun `admins maintain the questions and their order`() {
        val admin = createUser("Admin", UserRole.ADMIN)
        for (question in listOf("A?", "B?", "C?")) {
            post("/api/faq", admin, """{"question": "$question", "answer": "Válasz"}""")
                .andExpect { status { isCreated() } }
        }
        get("/api/faq").andExpect { jsonPath("$[*].question") { value(exactly("A?", "B?", "C?")) } }

        val (a, b, c) = faqRepository.findAllByOrderByPositionAscIdAsc().map { it.id }
        put("/api/faq/order", admin, """{"ids": ["$c", "$a", "$b"]}""").andExpect { status { isOk() } }
        put("/api/faq/$b", admin, """{"question": "B2?", "answer": "Válasz"}""").andExpect { status { isOk() } }
        delete("/api/faq/$a", admin).andExpect { status { isNoContent() } }

        get("/api/faq").andExpect { jsonPath("$[*].question") { value(exactly("C?", "B2?")) } }
    }

    /**
     * Tests: A new order in which a question is missing or listed twice, or which is empty.
     * Expected: 409 for all of them.
     */
    @Test
    fun `an outdated order is refused`() {
        val admin = createUser("Admin", UserRole.ADMIN)
        val a = faqRepository.save(FaqEntity("A?", "Válasz", 1)).id
        faqRepository.save(FaqEntity("B?", "Válasz", 2))

        for (ids in listOf("\"$a\"", "\"$a\", \"$a\"", "")) {
            put("/api/faq/order", admin, """{"ids": [$ids]}""").andExpect { status { isConflict() } }
        }
    }
}
