package hu.bme.dsk.features.users

import jakarta.persistence.LockModeType
import org.springframework.data.jpa.repository.JpaRepository
import org.springframework.data.jpa.repository.JpaSpecificationExecutor
import org.springframework.data.jpa.repository.Lock
import java.util.UUID

interface UserRepository : JpaRepository<UserEntity, UUID>, JpaSpecificationExecutor<UserEntity> {

    // Locked, because every login updates the user: a double click on the login button would otherwise be a conflict.

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    fun findByAuthId(authId: String): UserEntity?

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    fun findByGoogleId(googleId: String): UserEntity?
}
