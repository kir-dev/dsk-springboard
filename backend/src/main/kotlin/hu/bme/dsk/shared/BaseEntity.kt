package hu.bme.dsk.shared

import jakarta.persistence.Id
import jakarta.persistence.MappedSuperclass
import jakarta.persistence.Version
import java.util.UUID

/**
 * Common id and version of every entity.
 *
 * The id is assigned here and not by the database, so it must not be marked with `@GeneratedValue`. Spring Data
 * recognises a new entity by its empty [version]. Hibernate raises the version on every update, and rejects a save
 * that is based on outdated data.
 */
@MappedSuperclass
abstract class BaseEntity {

    @Id
    val id: UUID = UUID.randomUUID()

    @Version
    var version: Long? = null
        protected set

    override fun equals(other: Any?): Boolean = this === other || (other is BaseEntity && id == other.id)

    override fun hashCode(): Int = id.hashCode()

    override fun toString(): String = "${javaClass.simpleName}(id=$id)"
}
