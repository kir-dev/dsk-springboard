package hu.bme.dsk.shared.storage

import hu.bme.dsk.shared.config.DskProperties
import hu.bme.dsk.shared.errors.badRequest
import hu.bme.dsk.shared.errors.notFound
import net.coobird.thumbnailator.Thumbnails
import org.slf4j.LoggerFactory
import org.springframework.stereotype.Service
import java.io.ByteArrayInputStream
import java.io.IOException
import java.nio.file.Files
import java.nio.file.Path
import java.util.UUID
import javax.imageio.ImageIO

/**
 * Keeps uploaded images on the disk in two sizes: `<uuid>.jpg` for the detail view and `<uuid>-small.jpg` for lists.
 *
 * Both are drawn again from the pixels of the upload. This turns photos upright and drops hidden metadata, such as the
 * place where the photo was taken. The names are never reused, so browsers may cache the files forever.
 */
@Service
class ImageStorageService(properties: DskProperties) {

    private val log = LoggerFactory.getLogger(javaClass)
    private val directory: Path = properties.uploadDir.toAbsolutePath().normalize()

    /** Returns the name of the large version. */
    fun store(bytes: ByteArray): String {
        val format = requireImage(bytes)
        val name = "${UUID.randomUUID()}.${format.extension}"
        Files.createDirectories(directory)
        try {
            write(bytes, name, format.scaleTo(LARGE_PIXELS))
            write(bytes, smallName(name), format.scaleTo(SMALL_PIXELS))
        } catch (ex: IOException) {
            delete(name)
            log.warn("Could not process an uploaded image", ex)
            throw badRequest("A kép sérült, nem dolgozható fel.")
        }
        return name
    }

    fun find(name: String): Path {
        val file = directory.resolve(name)
        if (!FILE_NAME.matches(name) || !Files.isRegularFile(file)) throw notFound("A kép nem található.")
        return file
    }

    fun delete(name: String) {
        Files.deleteIfExists(directory.resolve(name))
        Files.deleteIfExists(directory.resolve(smallName(name)))
    }

    /** Looks at the content instead of the file name. */
    private fun requireImage(bytes: ByteArray): ImageFormat {
        val input = ImageIO.createImageInputStream(ByteArrayInputStream(bytes))
        val reader = ImageIO.getImageReaders(input).asSequence().firstOrNull()
        val extension = when (reader?.formatName?.lowercase()) {
            "jpeg" -> "jpg"
            "png" -> "png"
            else -> throw badRequest("Csak JPEG vagy PNG kép tölthető fel.")
        }
        try {
            reader.input = input
            val width = reader.getWidth(0)
            val height = reader.getHeight(0)
            // A tiny file can claim to be a huge picture, which would use up the memory when decoded.
            if (width.toLong() * height > MAX_PIXEL_COUNT) throw badRequest("A kép felbontása túl nagy.")
            return ImageFormat(extension, longestSide = maxOf(width, height))
        } catch (_: IOException) {
            throw badRequest("A kép sérült, nem dolgozható fel.")
        } finally {
            reader.dispose()
        }
    }

    private fun write(bytes: ByteArray, name: String, scale: Double) {
        Thumbnails.of(ByteArrayInputStream(bytes))
            .scale(scale)
            .outputQuality(JPEG_QUALITY)
            .toFile(directory.resolve(name).toFile())
    }

    private data class ImageFormat(val extension: String, val longestSide: Int) {
        /** Shrinks large images, never enlarges small ones. */
        fun scaleTo(maxSide: Int): Double = minOf(1.0, maxSide.toDouble() / longestSide)
    }

    companion object {
        private const val LARGE_PIXELS = 1600
        private const val SMALL_PIXELS = 480
        private const val JPEG_QUALITY = 0.85
        private const val MAX_PIXEL_COUNT = 50_000_000L
        private val FILE_NAME = Regex("[0-9a-f-]{36}(-small)?\\.(jpg|png)")

        fun smallName(name: String): String = "${name.substringBeforeLast('.')}-small.${name.substringAfterLast('.')}"

        fun url(name: String): String = "/api/images/$name"
    }
}
