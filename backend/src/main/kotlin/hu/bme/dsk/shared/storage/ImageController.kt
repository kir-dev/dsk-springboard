package hu.bme.dsk.shared.storage

import io.swagger.v3.oas.annotations.tags.Tag
import org.springframework.core.io.FileSystemResource
import org.springframework.core.io.Resource
import org.springframework.http.CacheControl
import org.springframework.http.MediaType
import org.springframework.http.ResponseEntity
import org.springframework.web.bind.annotation.GetMapping
import org.springframework.web.bind.annotation.PathVariable
import org.springframework.web.bind.annotation.RequestMapping
import org.springframework.web.bind.annotation.RestController
import java.time.Duration

@RestController
@Tag(name = "Images")
@RequestMapping("/api/images")
class ImageController(private val imageStorageService: ImageStorageService) {

    @GetMapping("/{name}")
    fun getImage(@PathVariable name: String): ResponseEntity<Resource> {
        val file = imageStorageService.find(name)
        return ResponseEntity.ok()
            .contentType(if (name.endsWith(".png")) MediaType.IMAGE_PNG else MediaType.IMAGE_JPEG)
            .cacheControl(CacheControl.maxAge(Duration.ofDays(365)).cachePublic().immutable())
            .body(FileSystemResource(file))
    }
}
