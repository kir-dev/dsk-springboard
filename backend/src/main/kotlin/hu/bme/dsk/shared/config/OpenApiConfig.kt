package hu.bme.dsk.shared.config

import io.swagger.v3.oas.models.OpenAPI
import io.swagger.v3.oas.models.info.Info
import org.springframework.context.annotation.Bean
import org.springframework.context.annotation.Configuration

@Configuration
class OpenApiConfig {

    @Bean
    fun openApi(): OpenAPI = OpenAPI().info(
        Info()
            .title("DSK API")
            .version("0.1.0")
            .description(
                "REST API of the Diák Sport Kör website. Uses a session cookie; every modifying request must send " +
                    "the value of the XSRF-TOKEN cookie in the X-XSRF-TOKEN header.",
            ),
    )
}
