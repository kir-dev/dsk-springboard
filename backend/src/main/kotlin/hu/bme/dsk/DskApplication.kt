package hu.bme.dsk

import org.springframework.boot.autoconfigure.SpringBootApplication
import org.springframework.boot.context.properties.ConfigurationPropertiesScan
import org.springframework.boot.runApplication

@SpringBootApplication
@ConfigurationPropertiesScan
class DskApplication

fun main(args: Array<String>) {
    runApplication<DskApplication>(*args)
}
