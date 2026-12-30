package hu.bme.dsk.features.equipment

import hu.bme.dsk.shared.storage.ImageStorageService
import org.springframework.stereotype.Service
import java.util.UUID

/**
 * Keeps the image files and the database in step. It is not transactional itself: the old files may only be deleted
 * after [EquipmentService.changeImage] has been committed, because a file cannot be rolled back.
 */
@Service
class EquipmentImageService(
    private val equipmentService: EquipmentService,
    private val imageStorageService: ImageStorageService,
) {

    fun replace(equipmentId: UUID, bytes: ByteArray): EquipmentDto {
        val image = imageStorageService.store(bytes)
        val before = try {
            equipmentService.changeImage(equipmentId, image)
        } catch (ex: RuntimeException) {
            imageStorageService.delete(image)
            throw ex
        }
        before?.let(imageStorageService::delete)
        return equipmentService.find(equipmentId)
    }

    fun remove(equipmentId: UUID) {
        equipmentService.changeImage(equipmentId, null)?.let(imageStorageService::delete)
    }
}
