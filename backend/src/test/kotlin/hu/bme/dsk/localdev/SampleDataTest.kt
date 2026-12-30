package hu.bme.dsk.localdev

import hu.bme.dsk.features.eventlog.EventCategory
import hu.bme.dsk.features.eventlog.EventLogRepository
import hu.bme.dsk.features.gymbooking.ReservationRepository
import hu.bme.dsk.features.renting.RentingRepository
import hu.bme.dsk.features.renting.RentingStatus
import hu.bme.dsk.shared.storage.ImageStorageService
import hu.bme.dsk.support.IntegrationTest
import org.junit.jupiter.api.BeforeEach
import org.junit.jupiter.api.Test
import org.springframework.beans.factory.annotation.Autowired
import org.springframework.boot.DefaultApplicationArguments
import org.springframework.test.context.ActiveProfiles
import kotlin.test.assertEquals
import kotlin.test.assertTrue

/** The made up content that fills an empty database in local development. */
@ActiveProfiles("dev")
class SampleDataTest : IntegrationTest() {

    @Autowired private lateinit var seeder: SampleDataSeeder

    @Autowired private lateinit var rentingRepository: RentingRepository

    @Autowired private lateinit var reservationRepository: ReservationRepository

    @Autowired private lateinit var eventLogRepository: EventLogRepository

    @Autowired private lateinit var imageStorageService: ImageStorageService

    @BeforeEach
    fun seed() = seeder.run(DefaultApplicationArguments())

    /**
     * Tests: The content of the database after the sample data was loaded.
     * Expected: There are rentings in every status, some gym bookings, and more than 10 images whose files
     * exist.
     */
    @Test
    fun `sample data covers every renting status and has images`() {
        assertEquals(RentingStatus.entries.toSet(), rentingRepository.findAll().map { it.status }.toSet())
        assertTrue(reservationRepository.count() > 0)

        val images = equipmentRepository.findAll().mapNotNull { it.image }
        assertTrue(images.size > 10)
        images.forEach(imageStorageService::find)
    }

    /**
     * Tests: The event log that belongs to the sample rentings and bookings.
     * Expected: Each has its request or booking in the log, and each returned renting its return. Nothing is
     * in the future, and it is always known whom an entry is about.
     */
    @Test
    fun `sample data has a history in the event log`() {
        val logs = eventLogRepository.findAll()
        assertEquals(rentingRepository.count().toInt(), logs.count { it.message.startsWith("Bérlési kérés") })
        assertEquals(reservationRepository.count().toInt(), logs.count { it.message.startsWith("Foglalás") })
        assertEquals(
            rentingRepository.findAll().count { it.status == RentingStatus.RETURNED },
            logs.count { it.message.startsWith("Bérlés kiadva -> visszahozva") },
        )
        assertTrue(logs.none { it.createdAt > clock.now })
        assertTrue(logs.filter { it.category != EventCategory.USER }.all { it.affectedUser != null })
    }

    /**
     * Tests: Starting the application again with a filled database.
     * Expected: The number of users does not change.
     */
    @Test
    fun `sample data is loaded only once`() {
        val before = userRepository.count()
        seeder.run(DefaultApplicationArguments())
        assertEquals(before, userRepository.count())
    }
}
