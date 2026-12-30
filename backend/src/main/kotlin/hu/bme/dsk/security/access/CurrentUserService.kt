package hu.bme.dsk.security.access

import hu.bme.dsk.features.users.UserEntity
import hu.bme.dsk.features.users.UserRepository
import org.springframework.data.repository.findByIdOrNull
import org.springframework.security.authentication.AuthenticationCredentialsNotFoundException
import org.springframework.security.core.Authentication
import org.springframework.security.core.context.SecurityContextHolder
import org.springframework.stereotype.Service
import org.springframework.transaction.annotation.Transactional
import java.util.UUID

/** The only source of "who is sending this request". User ids sent by the client are never trusted. */
@Service
class CurrentUserService(private val userRepository: UserRepository) {

    @Transactional(readOnly = true)
    fun requireUser(): UserEntity =
        findUser() ?: throw AuthenticationCredentialsNotFoundException("No logged in user")

    /** Null for guests. */
    @Transactional(readOnly = true)
    fun findUser(): UserEntity? {
        val principal = SecurityContextHolder.getContext().authentication?.principal as? DskPrincipal
        return principal?.let { userRepository.findByIdOrNull(it.userId) }?.also { it.roles }
    }

    /** Null if the user of the session no longer exists. */
    @Transactional(readOnly = true)
    fun authenticate(userId: UUID): Authentication? = userRepository.findByIdOrNull(userId)?.let(::authenticationOf)
}
