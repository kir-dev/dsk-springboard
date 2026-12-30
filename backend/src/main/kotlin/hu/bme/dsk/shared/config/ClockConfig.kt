package hu.bme.dsk.shared.config

import org.springframework.context.annotation.Bean
import org.springframework.context.annotation.Configuration
import java.time.Clock
import java.time.ZoneId

@Configuration
class ClockConfig {

    /**
     * Every "now" and "today" comes from this clock, so tests can replace it. Its zone decides what counts as a day,
     * independently of the zone of the server.
     */
    @Bean
    fun clock(): Clock = Clock.system(ZoneId.of("Europe/Budapest"))
}
