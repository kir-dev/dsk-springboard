package hu.bme.dsk.support

import org.springframework.boot.test.context.TestConfiguration
import org.springframework.context.annotation.Bean
import org.springframework.context.annotation.Primary
import java.time.Clock
import java.time.Instant
import java.time.LocalDateTime
import java.time.ZoneId

val BUDAPEST: ZoneId = ZoneId.of("Europe/Budapest")

/** Monday morning. */
val NOW: Instant = local("2027-01-04T10:15")

fun local(dateTime: String): Instant = LocalDateTime.parse(dateTime).atZone(BUDAPEST).toInstant()

class TestClock(var now: Instant = NOW) : Clock() {
    override fun instant(): Instant = now
    override fun getZone(): ZoneId = BUDAPEST
    override fun withZone(zone: ZoneId): Clock = fixed(now, zone)
}

@TestConfiguration
class TestClockConfig {
    @Bean
    @Primary
    fun testClock() = TestClock()
}
