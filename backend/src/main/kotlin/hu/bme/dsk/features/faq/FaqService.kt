package hu.bme.dsk.features.faq

import hu.bme.dsk.features.eventlog.EventCategory
import hu.bme.dsk.features.eventlog.EventLogService
import hu.bme.dsk.security.access.CurrentUserService
import hu.bme.dsk.shared.errors.conflict
import hu.bme.dsk.shared.errors.notFound
import org.springframework.data.repository.findByIdOrNull
import org.springframework.stereotype.Service
import org.springframework.transaction.annotation.Transactional
import java.util.UUID

@Service
class FaqService(
    private val faqRepository: FaqRepository,
    private val currentUserService: CurrentUserService,
    private val eventLogService: EventLogService,
) {

    @Transactional(readOnly = true)
    fun findAll(): List<FaqDto> = faqRepository.findAllByOrderByPositionAscIdAsc().map(::FaqDto)

    @Transactional
    fun create(dto: SaveFaqDto): FaqDto {
        val last = faqRepository.findAllByOrderByPositionAscIdAsc().lastOrNull()
        val faq = faqRepository.save(
            FaqEntity(dto.question.trim(), dto.answer.trim(), position = (last?.position ?: 0) + 1),
        )
        record("Új GYIK: ${faq.question}")
        return FaqDto(faq)
    }

    @Transactional
    fun update(id: UUID, dto: SaveFaqDto): FaqDto {
        val faq = require(id)
        faq.question = dto.question.trim()
        faq.answer = dto.answer.trim()
        record("Módosított GYIK: ${faq.question}")
        return FaqDto(faq)
    }

    @Transactional
    fun reorder(ids: List<UUID>): List<FaqDto> {
        val faqs = faqRepository.findAll().associateBy { it.id }
        // Somebody else may have added or deleted a question since the list was loaded.
        if (ids.size != faqs.size || ids.toSet() != faqs.keys) {
            throw conflict("A kérdések listája közben megváltozott. Frissítsd az oldalt, és próbáld újra.")
        }
        ids.forEachIndexed { index, id -> faqs.getValue(id).position = index + 1 }
        record("A GYIK sorrendje megváltozott")
        return ids.map { FaqDto(faqs.getValue(it)) }
    }

    @Transactional
    fun delete(id: UUID) {
        val faq = require(id)
        faqRepository.delete(faq)
        record("Törölt GYIK: ${faq.question}")
    }

    private fun require(id: UUID) = faqRepository.findByIdOrNull(id) ?: throw notFound("A kérdés nem található.")

    private fun record(message: String) =
        eventLogService.recordManaged(currentUserService.requireUser(), EventCategory.FAQ, message)
}
