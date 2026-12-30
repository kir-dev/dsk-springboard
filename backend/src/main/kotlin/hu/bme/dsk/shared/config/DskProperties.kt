package hu.bme.dsk.shared.config

import org.springframework.boot.context.properties.ConfigurationProperties
import java.nio.file.Path
import java.time.Duration
import java.time.LocalTime

/** Typed view of the `dsk.*` section of application.yaml. */
@ConfigurationProperties("dsk")
data class DskProperties(
    val frontendUrl: String,
    val uploadDir: Path,
    /** AuthSCH or Google user ids that receive the ADMIN role when they log in. */
    val adminIds: Set<String> = emptySet(),
    /** Where the admins see the visitor statistics. A shared link of Plausible also appears inside the site. */
    val statisticsUrl: String = "",
    val openingHours: OpeningHours,
    val gym: Gym,
    val auth: Auth,
) {
    /** Hours of both the equipment storage and the gym. A [close] of 00:00 means the end of the day. */
    data class OpeningHours(val open: LocalTime, val close: LocalTime, val step: Duration)

    data class Gym(val maxDuration: Duration, val maxDaysAhead: Long)

    data class Auth(val authsch: Client, val google: Client)

    data class Client(val clientId: String = "", val clientSecret: String = "", val redirectUri: String) {
        val configured: Boolean
            get() = clientId.isNotBlank() && clientSecret.isNotBlank()

        // Keeps the secret out of logs and error messages.
        override fun toString() = "Client(clientId=$clientId, redirectUri=$redirectUri)"
    }
}
