package hu.bme.dsk.support

import hu.bme.dsk.shared.config.DskProperties
import java.nio.file.Path
import java.time.Duration
import java.time.LocalTime

/** Settings for tests that do not start the application. */
fun testProperties(uploadDir: Path = Path.of("unused")) = DskProperties(
    frontendUrl = "http://localhost:5173",
    uploadDir = uploadDir,
    openingHours = DskProperties.OpeningHours(LocalTime.of(8, 0), LocalTime.MIDNIGHT, Duration.ofMinutes(30)),
    gym = DskProperties.Gym(maxDuration = Duration.ofHours(4), maxDaysAhead = 14),
    auth = DskProperties.Auth(DskProperties.Client(redirectUri = ""), DskProperties.Client(redirectUri = "")),
)
