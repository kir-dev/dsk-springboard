package hu.bme.dsk.shared.storage

import hu.bme.dsk.support.testProperties
import org.junit.jupiter.api.Test
import org.junit.jupiter.api.assertThrows
import org.junit.jupiter.api.io.TempDir
import org.springframework.http.HttpStatus
import org.springframework.web.server.ResponseStatusException
import java.awt.image.BufferedImage
import java.io.ByteArrayOutputStream
import java.nio.file.Files
import java.nio.file.Path
import javax.imageio.ImageIO
import kotlin.test.assertContains
import kotlin.test.assertEquals
import kotlin.test.assertFalse
import kotlin.test.assertTrue

class ImageStorageServiceTest {

    @TempDir
    lateinit var directory: Path

    private val service by lazy { ImageStorageService(testProperties(uploadDir = directory)) }

    private fun image(format: String, width: Int, height: Int): ByteArray = ByteArrayOutputStream().use {
        ImageIO.write(BufferedImage(width, height, BufferedImage.TYPE_INT_RGB), format, it)
        it.toByteArray()
    }

    private fun sizeOf(name: String) = ImageIO.read(service.find(name).toFile()).let { it.width to it.height }

    /**
     * Tests: A JPEG of 3200x2400 pixels.
     * Expected: A version of 1600x1200 and one of 480x360, both with the original proportions.
     */
    @Test
    fun `stores a large and a small version`() {
        val name = service.store(image("jpg", 3200, 2400))

        assertTrue(name.endsWith(".jpg"))
        assertEquals(1600 to 1200, sizeOf(name))
        assertEquals(480 to 360, sizeOf(ImageStorageService.smallName(name)))
    }

    /**
     * Tests: A PNG of 100x50 pixels.
     * Expected: Both versions stay 100x50, and it stays a PNG.
     */
    @Test
    fun `does not enlarge small images`() {
        val name = service.store(image("png", 100, 50))

        assertTrue(name.endsWith(".png"))
        assertEquals(100 to 50, sizeOf(name))
        assertEquals(100 to 50, sizeOf(ImageStorageService.smallName(name)))
    }

    /**
     * Tests: A photo that is stored lying on its side, with a note to turn it, as phones do.
     * Expected: Both versions are upright, and the metadata, which could contain the place, is gone.
     */
    @Test
    fun `turns photos upright and drops their metadata`() {
        val name = service.store(rotatedPhoto(width = 800, height = 400))

        assertEquals(400 to 800, sizeOf(name))
        assertEquals(240 to 480, sizeOf(ImageStorageService.smallName(name)))
        assertFalse(Files.readString(service.find(name), Charsets.ISO_8859_1).contains("Exif"))
    }

    /**
     * Tests: An empty file, a text, a GIF and a PNG that is cut off.
     * Expected: 400 for all of them, and nothing is left on the disk.
     */
    @Test
    fun `rejects everything that is not a JPEG or PNG image`() {
        val broken = image("png", 100, 100).copyOf(60)
        for (bytes in listOf(ByteArray(0), "not an image".toByteArray(), image("gif", 10, 10), broken)) {
            val error = assertThrows<ResponseStatusException> { service.store(bytes) }
            assertEquals(HttpStatus.BAD_REQUEST, error.statusCode)
        }
        assertEquals(0, Files.list(directory).use { it.count() })
    }

    /**
     * Tests: A tiny PNG whose header claims more than 32000x32000 pixels.
     * Expected: Refused because of its resolution, before it could fill the memory.
     */
    @Test
    fun `rejects small files that claim to be huge images`() {
        val png = image("png", 10, 10)
        // Width and height are the two integers after the first 16 bytes of a PNG.
        for (offset in listOf(16, 20)) byteArrayOf(0, 0, 0x7F, 0x7F).copyInto(png, offset)

        val error = assertThrows<ResponseStatusException> { service.store(png) }
        assertContains(error.reason!!, "felbontása")
    }

    /**
     * Tests: File names that the application did not create, including ones that lead out of the directory.
     * Expected: 404 for all of them.
     */
    @Test
    fun `only serves its own files`() {
        Files.writeString(directory.resolve("secret.jpg"), "secret")
        for (name in listOf("secret.jpg", "../application.yaml", "..\\application.yaml", "")) {
            val error = assertThrows<ResponseStatusException> { service.find(name) }
            assertEquals(HttpStatus.NOT_FOUND, error.statusCode)
        }
    }

    /**
     * Tests: Deleting a stored image.
     * Expected: The directory is empty.
     */
    @Test
    fun `deletes both versions`() {
        val name = service.store(image("jpg", 600, 600))
        service.delete(name)
        assertEquals(0, Files.list(directory).use { it.count() })
    }

    /** A JPEG with an EXIF header that says "turn it by 90 degrees", as phones save portrait photos. */
    private fun rotatedPhoto(width: Int, height: Int): ByteArray {
        val jpeg = image("jpg", width, height)
        val tiff = byteArrayOf(
            'M'.code.toByte(), 'M'.code.toByte(), 0, 42, 0, 0, 0, 8, // big endian, first directory at 8
            0, 1, // one entry
            0x01, 0x12, 0, 3, 0, 0, 0, 1, 0, 6, 0, 0, // orientation = 6
            0, 0, 0, 0, // no more directories
        )
        val exif = "Exif".toByteArray() + byteArrayOf(0, 0) + tiff
        val length = exif.size + 2
        val segment = byteArrayOf(0xFF.toByte(), 0xE1.toByte(), (length shr 8).toByte(), length.toByte()) + exif
        return jpeg.copyOfRange(0, 2) + segment + jpeg.copyOfRange(2, jpeg.size)
    }
}
