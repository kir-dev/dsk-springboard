package hu.bme.dsk.shared.errors

import org.slf4j.LoggerFactory
import org.springframework.dao.ConcurrencyFailureException
import org.springframework.dao.DataIntegrityViolationException
import org.springframework.http.HttpHeaders
import org.springframework.http.HttpStatus
import org.springframework.http.HttpStatusCode
import org.springframework.http.ProblemDetail
import org.springframework.http.ResponseEntity
import org.springframework.security.access.AccessDeniedException
import org.springframework.security.core.AuthenticationException
import org.springframework.security.web.csrf.CsrfException
import org.springframework.web.bind.MethodArgumentNotValidException
import org.springframework.web.bind.annotation.ExceptionHandler
import org.springframework.web.bind.annotation.RestControllerAdvice
import org.springframework.web.context.request.WebRequest
import org.springframework.web.server.ResponseStatusException
import org.springframework.web.servlet.mvc.method.annotation.ResponseEntityExceptionHandler

/**
 * Turns every error into the same JSON shape (RFC 9457 problem detail). `detail` can be shown to the user as it is,
 * `fieldErrors` maps invalid fields to messages.
 */
@RestControllerAdvice
class GlobalExceptionHandler : ResponseEntityExceptionHandler() {

    private val log = LoggerFactory.getLogger(javaClass)

    override fun handleMethodArgumentNotValid(
        ex: MethodArgumentNotValidException,
        headers: HttpHeaders,
        status: HttpStatusCode,
        request: WebRequest,
    ): ResponseEntity<Any>? {
        val problem = ProblemDetail.forStatusAndDetail(status, "Hibás vagy hiányzó adatok.")
        problem.setProperty(
            "fieldErrors",
            ex.bindingResult.fieldErrors.associate { it.field to (it.defaultMessage ?: "Érvénytelen érték.") },
        )
        return ResponseEntity.status(status).body(problem)
    }

    /** Every exception known by Spring MVC ends up here, including our own [ResponseStatusException]s. */
    override fun handleExceptionInternal(
        ex: Exception,
        body: Any?,
        headers: HttpHeaders,
        statusCode: HttpStatusCode,
        request: WebRequest,
    ): ResponseEntity<Any>? {
        val message = (ex as? ResponseStatusException)?.reason ?: defaultMessage(statusCode)
        return ResponseEntity.status(statusCode).headers(headers)
            .body(ProblemDetail.forStatusAndDetail(statusCode, message))
    }

    @ExceptionHandler(AuthenticationException::class)
    fun handleUnauthenticated(): ProblemDetail = problem(HttpStatus.UNAUTHORIZED)

    @ExceptionHandler(AccessDeniedException::class)
    fun handleForbidden(ex: AccessDeniedException): ProblemDetail =
        if (ex is CsrfException) {
            problem(HttpStatus.FORBIDDEN, "A munkameneted lejárt. Töltsd újra az oldalt.")
        } else {
            problem(HttpStatus.FORBIDDEN)
        }

    /** Two requests changed the same data at the same time. */
    @ExceptionHandler(ConcurrencyFailureException::class)
    fun handleConcurrentChange(): ProblemDetail =
        problem(HttpStatus.CONFLICT, "Közben valaki más is módosította. Frissítsd az oldalt, és próbáld újra.")

    @ExceptionHandler(DataIntegrityViolationException::class)
    fun handleConstraintViolation(ex: DataIntegrityViolationException): ProblemDetail {
        log.warn("Rejected by a database constraint: {}", ex.mostSpecificCause.message)
        return problem(HttpStatus.CONFLICT, "Az adat ütközik egy már meglévővel.")
    }

    @ExceptionHandler(Exception::class)
    fun handleUnexpected(ex: Exception): ProblemDetail {
        log.error("Unexpected error", ex)
        return problem(HttpStatus.INTERNAL_SERVER_ERROR)
    }

    private fun problem(status: HttpStatus, message: String = defaultMessage(status)) =
        ProblemDetail.forStatusAndDetail(status, message)

    private fun defaultMessage(status: HttpStatusCode): String = when (status.value()) {
        400 -> "Érvénytelen kérés."
        401 -> "Bejelentkezés szükséges."
        403 -> "Nincs jogosultságod ehhez a művelethez."
        404 -> "A keresett oldal nem található."
        413 -> "A fájl mérete legfeljebb 5 MB lehet."
        in 400..499 -> "A kérés nem teljesíthető."
        else -> "Váratlan hiba történt. Próbáld újra később."
    }
}
