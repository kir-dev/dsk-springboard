package hu.bme.dsk.features.faq

import hu.bme.dsk.security.access.AdminOnly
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
import org.springframework.web.bind.annotation.ResponseStatus
import org.springframework.web.bind.annotation.RestController
import java.util.UUID

@RestController
@Tag(name = "FAQ")
@RequestMapping("/api/faq")
class FaqController(private val faqService: FaqService) {

    @GetMapping
    fun getFaqs(): List<FaqDto> = faqService.findAll()

    @AdminOnly
    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    @Operation(summary = "Add a question to the end of the list")
    fun createFaq(@Valid @RequestBody dto: SaveFaqDto): FaqDto = faqService.create(dto)

    @AdminOnly
    @PutMapping("/order")
    @Operation(summary = "Set the order of all questions")
    fun reorderFaqs(@RequestBody dto: ReorderFaqDto): List<FaqDto> = faqService.reorder(dto.ids)

    @AdminOnly
    @PutMapping("/{faqId}")
    fun updateFaq(@PathVariable faqId: UUID, @Valid @RequestBody dto: SaveFaqDto): FaqDto =
        faqService.update(faqId, dto)

    @AdminOnly
    @DeleteMapping("/{faqId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    fun deleteFaq(@PathVariable faqId: UUID) = faqService.delete(faqId)
}
