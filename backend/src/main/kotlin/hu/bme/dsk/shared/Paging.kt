package hu.bme.dsk.shared

import jakarta.persistence.criteria.CriteriaBuilder
import jakarta.persistence.criteria.Expression
import jakarta.persistence.criteria.Predicate
import org.springframework.data.domain.Page
import org.springframework.data.domain.PageRequest
import org.springframework.data.domain.Sort

private const val MAX_PAGE_SIZE = 50
private const val MAX_PAGE = 100_000

/** One page of a list, together with what a pager needs. [page] starts from zero. */
data class PageResponse<T>(
    val items: List<T>,
    val page: Int,
    val size: Int,
    val totalElements: Long,
    val totalPages: Int,
) {
    companion object {
        fun <E : Any, T> of(source: Page<E>, transform: (E) -> T): PageResponse<T> = PageResponse(
            items = source.content.map(transform),
            page = source.number,
            size = source.size,
            totalElements = source.totalElements,
            totalPages = source.totalPages,
        )
    }
}

/** Forces client supplied values into a sane range, and adds the id as tie-breaker to keep pages stable. */
fun pageRequest(page: Int, size: Int, sort: Sort): PageRequest =
    PageRequest.of(page.coerceIn(0, MAX_PAGE), size.coerceIn(1, MAX_PAGE_SIZE), sort.and(Sort.by("id")))

/** Case-insensitive "contains" condition. Wildcards typed by the user are treated as plain characters. */
fun CriteriaBuilder.containsIgnoreCase(field: Expression<String>, text: String): Predicate {
    val escaped = text.trim().lowercase().replace(Regex("""[\\%_]""")) { "\\" + it.value }
    return like(lower(field), "%$escaped%", '\\')
}
