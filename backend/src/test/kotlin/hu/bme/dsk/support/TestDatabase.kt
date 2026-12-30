package hu.bme.dsk.support

import io.zonky.test.db.postgres.embedded.EmbeddedPostgres
import org.springframework.test.context.DynamicPropertyRegistry

/** A real PostgreSQL that lives as long as the test process. The rules under test partly live in the database. */
object TestDatabase {

    private val server: EmbeddedPostgres by lazy { EmbeddedPostgres.start() }

    private var databaseCount = 0

    /** Points the application at a new, empty database. */
    fun register(registry: DynamicPropertyRegistry) {
        val database = "dsk_test_${++databaseCount}"
        server.postgresDatabase.connection.use { connection ->
            connection.createStatement().use { it.execute("CREATE DATABASE $database") }
        }
        registry.add("spring.datasource.url") { server.getJdbcUrl("postgres", database) }
        registry.add("spring.datasource.username") { "postgres" }
        registry.add("spring.datasource.password") { "postgres" }
    }
}
