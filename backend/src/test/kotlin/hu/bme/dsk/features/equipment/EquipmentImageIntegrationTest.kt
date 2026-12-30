package hu.bme.dsk.features.equipment

import com.jayway.jsonpath.JsonPath
import hu.bme.dsk.features.users.UserRole
import hu.bme.dsk.security.access.authenticationOf
import hu.bme.dsk.support.IntegrationTest
import org.hamcrest.Matchers.containsString
import org.junit.jupiter.api.Test
import org.springframework.http.HttpMethod
import org.springframework.mock.web.MockMultipartFile
import org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.authentication
import org.springframework.test.web.servlet.multipart
import java.awt.image.BufferedImage
import java.io.ByteArrayOutputStream
import javax.imageio.ImageIO
import kotlin.test.assertEquals

/** The picture of an equipment through the API. The processing of the files is in ImageStorageServiceTest. */
class EquipmentImageIntegrationTest : IntegrationTest() {

    private val manager by lazy { createUser("Lili", UserRole.EQUIPMENT_RENTER) }

    /**
     * Tests: Uploading an image with a misleading name and type, then something that is not an image, a
     * second image, and removing it.
     * Expected: The image and its small version are served as PNG and can be cached for good. The wrong file
     * is 400 and keeps the old image. Replaced and removed images are 404.
     */
    @Test
    fun `an image can be uploaded, replaced and removed`() {
        val ball = createEquipment()
        val url = "/api/equipments/${ball.id}/image"
        fun upload(bytes: ByteArray) = mockMvc.multipart(HttpMethod.PUT, url) {
            file(MockMultipartFile("file", "whatever.exe", "text/plain", bytes))
            withCsrf()
            with(authentication(authenticationOf(manager)))
        }

        val first = upload(png()).andExpect { status { isOk() } }.andReturn().response.contentAsString
        val firstImage = JsonPath.read<String>(first, "$.imageUrl")
        val thumbnail = JsonPath.read<String>(first, "$.thumbnailUrl")
        for (image in listOf(firstImage, thumbnail)) {
            get(image).andExpect {
                status { isOk() }
                content { contentType("image/png") }
                header { string("Cache-Control", containsString("immutable")) }
            }
        }

        upload("not an image".toByteArray()).andExpect { status { isBadRequest() } }
        get(firstImage).andExpect { status { isOk() } }

        val second = upload(png()).andExpect { status { isOk() } }.andReturn().response.contentAsString
        get(firstImage).andExpect { status { isNotFound() } }
        get(thumbnail).andExpect { status { isNotFound() } }

        delete(url, manager).andExpect { status { isNoContent() } }
        get(JsonPath.read(second, "$.imageUrl")).andExpect { status { isNotFound() } }
        assertEquals(null, equipmentRepository.findAll().single().image)
    }

    private fun png(): ByteArray = ByteArrayOutputStream().use {
        ImageIO.write(BufferedImage(600, 400, BufferedImage.TYPE_INT_RGB), "png", it)
        it.toByteArray()
    }
}
