package hu.bme.dsk.shared.errors

import org.springframework.http.HttpStatus
import org.springframework.web.server.ResponseStatusException

// Business errors. The messages are shown to the user, so they are in Hungarian.

fun badRequest(message: String) = ResponseStatusException(HttpStatus.BAD_REQUEST, message)

fun notFound(message: String) = ResponseStatusException(HttpStatus.NOT_FOUND, message)

fun conflict(message: String) = ResponseStatusException(HttpStatus.CONFLICT, message)
