package hu.bme.dsk.localdev

import hu.bme.dsk.features.equipment.EquipmentEntity
import hu.bme.dsk.features.equipment.EquipmentRepository
import hu.bme.dsk.features.equipment.SportEntity
import hu.bme.dsk.features.equipment.SportRepository
import hu.bme.dsk.features.eventlog.EventCategory
import hu.bme.dsk.features.eventlog.EventLogEntity
import hu.bme.dsk.features.eventlog.EventLogRepository
import hu.bme.dsk.features.faq.FaqEntity
import hu.bme.dsk.features.faq.FaqRepository
import hu.bme.dsk.features.gymbooking.ReservationEntity
import hu.bme.dsk.features.gymbooking.ReservationRepository
import hu.bme.dsk.features.gymbooking.ReservationStatus
import hu.bme.dsk.features.news.ArticleEntity
import hu.bme.dsk.features.news.ArticleRepository
import hu.bme.dsk.features.renting.RentingEntity
import hu.bme.dsk.features.renting.RentingItemEntity
import hu.bme.dsk.features.renting.RentingRepository
import hu.bme.dsk.features.renting.RentingStatus
import hu.bme.dsk.features.users.LoginProvider
import hu.bme.dsk.features.users.UserEntity
import hu.bme.dsk.features.users.UserRepository
import hu.bme.dsk.features.users.UserRole
import hu.bme.dsk.shared.PeriodPolicy
import hu.bme.dsk.shared.storage.ImageStorageService
import org.slf4j.LoggerFactory
import org.springframework.boot.ApplicationArguments
import org.springframework.boot.ApplicationRunner
import org.springframework.context.annotation.Profile
import org.springframework.core.io.ClassPathResource
import org.springframework.stereotype.Component
import org.springframework.transaction.annotation.Transactional
import java.time.Clock
import java.time.Duration
import java.time.Instant
import java.time.LocalDate

/**
 * Fills an empty database when the application starts in local development. All dates are relative to the first start,
 * so there are past, current and future rentings and bookings, too.
 */
@Profile("dev")
@Component
class SampleDataSeeder(
    private val userRepository: UserRepository,
    private val sportRepository: SportRepository,
    private val equipmentRepository: EquipmentRepository,
    private val articleRepository: ArticleRepository,
    private val faqRepository: FaqRepository,
    private val rentingRepository: RentingRepository,
    private val reservationRepository: ReservationRepository,
    private val eventLogRepository: EventLogRepository,
    private val imageStorageService: ImageStorageService,
    private val periodPolicy: PeriodPolicy,
    private val clock: Clock,
) : ApplicationRunner {

    private val log = LoggerFactory.getLogger(javaClass)

    @Transactional
    override fun run(args: ApplicationArguments) {
        if (userRepository.count() > 0) return

        val users = MockUser.entries.associateWith(::saveUser)
        val equipments = saveEquipments()
        saveArticles(users.getValue(MockUser.BLOGGER))
        saveFaqs()
        saveRentings(users, equipments)
        saveReservations(users)
        eventLogRepository.save(
            EventLogEntity(
                actor = users.getValue(MockUser.ADMIN),
                actorRole = UserRole.ADMIN,
                affectedUser = null,
                category = EventCategory.USER,
                message = "Betöltött példaadatok",
                createdAt = clock.instant(),
            ),
        )
        log.info("Loaded the sample data")
    }

    private fun saveUser(mock: MockUser): UserEntity = userRepository.save(
        UserEntity(
            displayName = mock.displayName,
            email = mock.profile.email,
            authId = mock.profile.externalId.takeIf { mock.provider == LoginProvider.AUTHSCH },
            googleId = mock.profile.externalId.takeIf { mock.provider == LoginProvider.GOOGLE },
            grantedRoles = mock.roles,
            createdAt = at(-60, 10),
        ),
    )

    private fun saveEquipments(): Map<String, EquipmentEntity> {
        val sports = SampleContent.equipments.map { it.sport }.distinct()
            .associateWith { sportRepository.save(SportEntity(it)) }
        return SampleContent.equipments.associate {
            val image = it.image?.let { name ->
                imageStorageService.store(ClassPathResource("image-samples/$name.jpg").contentAsByteArray)
            }
            it.name to equipmentRepository.save(
                EquipmentEntity(sports.getValue(it.sport), it.name, it.description, it.count, image),
            )
        }
    }

    private fun saveArticles(author: UserEntity) {
        val count = SampleContent.articles.size
        SampleContent.articles.forEachIndexed { index, (title, content) ->
            val day = -7L * (count - index) + 5
            // One of them was changed the next day.
            val editedAt = if (index == count / 2) at(day + 1, 18) else null
            articleRepository.save(ArticleEntity(author, title, content, at(day, 12), editedAt))
        }
    }

    private fun saveFaqs() = SampleContent.faqs.forEachIndexed { index, (question, answer) ->
        faqRepository.save(FaqEntity(question, answer, index + 1))
    }

    private fun saveRentings(users: Map<MockUser, UserEntity>, equipments: Map<String, EquipmentEntity>) {
        val authschUser = users.getValue(MockUser.USER)
        val googleUser = users.getValue(MockUser.GOOGLE_USER)
        val blogger = users.getValue(MockUser.BLOGGER)
        val manager = users.getValue(MockUser.EQUIPMENT_RENTER)

        fun save(user: UserEntity, start: Instant, end: Instant, status: RentingStatus, vararg items: Pair<String, Int>) {
            val renting = RentingEntity(user, start, end, status, createdAt = createdBefore(start))
            items.mapTo(renting.items) { (name, count) ->
                RentingItemEntity(renting, equipments.getValue(name), count)
            }
            if (status == RentingStatus.ISSUED || status == RentingStatus.RETURNED) {
                renting.issuingUser = manager
                renting.issuedAt = start
            }
            if (status == RentingStatus.RETURNED) {
                renting.returningUser = manager
                renting.returnedAt = end
            }
            rentingRepository.save(renting)
            logRenting(renting, manager)
        }

        save(authschUser, at(-40, 10), at(-38, 18), RentingStatus.RETURNED, "Sátor" to 2, "Hálózsák" to 4)
        save(authschUser, at(-20, 16), at(-20, 20), RentingStatus.RETURNED, "Focilabda" to 1)
        save(authschUser, at(-9, 9), at(-9, 12), RentingStatus.REJECTED, "Airsoft fegyver" to 8)
        save(authschUser, at(-1, 10), at(2, 18), RentingStatus.ISSUED, "Tollasütő" to 4)
        save(authschUser, at(3, 14), at(3, 20), RentingStatus.ACCEPTED, "Focilabda" to 2, "Jelzőmez" to 10)
        save(authschUser, at(8, 10), at(10, 18), RentingStatus.REQUESTED, "Síléc" to 2)
        save(googleUser, at(-15, 10), at(-14, 12), RentingStatus.RETURNED, "Pingpong ütő" to 4)
        // Should have been returned four days ago, so the only net stays unavailable.
        save(googleUser, at(-6, 10), at(-4, 18), RentingStatus.ISSUED, "Röplabda" to 2, "Röplabdaháló" to 1)
        save(googleUser, at(5, 8), at(5, 24), RentingStatus.CANCELLED, "Pingpong asztal" to 1)
        save(googleUser, at(6, 12), at(7, 12), RentingStatus.REQUESTED, "Pingpong asztal" to 2, "Pingpong ütő" to 8)
        save(blogger, at(9, 10), at(12, 20), RentingStatus.REQUESTED, "Síléc" to 3, "Hálózsák" to 3)
    }

    private fun saveReservations(users: Map<MockUser, UserEntity>) {
        val authschUser = users.getValue(MockUser.USER)
        val googleUser = users.getValue(MockUser.GOOGLE_USER)
        val manager = users.getValue(MockUser.GYM_RENTER)

        fun save(
            user: UserEntity,
            title: String,
            day: Long,
            from: Int,
            to: Int,
            status: ReservationStatus = ReservationStatus.BOOKED,
        ) {
            val start = at(day, from)
            val reservation = reservationRepository.save(
                ReservationEntity(user, title, start, at(day, to), status, createdAt = createdBefore(start)),
            )
            val period = periodPolicy.format(reservation.period)
            logOwn(user, EventCategory.GYM, "Foglalás: $period", reservation.createdAt)
            if (status == ReservationStatus.CANCELLED) {
                logOwn(user, EventCategory.GYM, "Visszavont foglalás: $period", reservation.createdAt.plus(DECISION_TIME))
            }
        }

        save(authschUser, "Kezdő boxedzés", -10, 18, 20)
        save(googleUser, "Zsákolás", -8, 17, 19)
        save(authschUser, "Kezdő boxedzés", -3, 19, 21, ReservationStatus.CANCELLED)
        save(manager, "Takarítás", -2, 10, 12)
        save(googleUser, "Zsákolás", -1, 16, 18)
        save(authschUser, "Kezdő boxedzés", 1, 18, 20)
        save(googleUser, "Zsákolás", 1, 20, 22)
        save(manager, "Önvédelmi tanfolyam", 2, 8, 12)
        save(googleUser, "Köredzés", 3, 14, 18)
        save(authschUser, "Esti edzés", 5, 20, 24)
        save(googleUser, "Zsákolás", 6, 10, 11, ReservationStatus.CANCELLED)
        save(manager, "Önvédelmi tanfolyam", 8, 16, 18)
    }

    /** The same entries as if the renting had really gone through its steps. */
    private fun logRenting(renting: RentingEntity, manager: UserEntity) {
        val user = renting.creatingUser
        val period = periodPolicy.format(renting.period)
        val decidedAt = renting.createdAt.plus(DECISION_TIME)

        fun logStep(from: RentingStatus, to: RentingStatus, createdAt: Instant) = eventLogRepository.save(
            EventLogEntity(
                actor = manager,
                actorRole = EventCategory.RENTING.managerRole,
                affectedUser = user,
                category = EventCategory.RENTING,
                message = "Bérlés ${from.label} -> ${to.label}: $period",
                createdAt = createdAt,
            ),
        )

        logOwn(user, EventCategory.RENTING, "Bérlési kérés: $period (${renting.itemSummary})", renting.createdAt)
        when (renting.status) {
            RentingStatus.REQUESTED -> Unit
            RentingStatus.CANCELLED -> logOwn(user, EventCategory.RENTING, "Visszavont bérlés: $period", decidedAt)
            RentingStatus.REJECTED -> logStep(RentingStatus.REQUESTED, RentingStatus.REJECTED, decidedAt)
            else -> logStep(RentingStatus.REQUESTED, RentingStatus.ACCEPTED, decidedAt)
        }
        renting.issuedAt?.let { logStep(RentingStatus.ACCEPTED, RentingStatus.ISSUED, it) }
        renting.returnedAt?.let { logStep(RentingStatus.ISSUED, RentingStatus.RETURNED, it) }
    }

    private fun logOwn(user: UserEntity, category: EventCategory, message: String, createdAt: Instant) =
        eventLogRepository.save(EventLogEntity(user, user.ownRole, user, category, message, createdAt))

    /** Some days before the start, but always in the past, even for things that start later. */
    private fun createdBefore(start: Instant): Instant = minOf(start.minus(Duration.ofDays(4)), at(-1, 12))

    /** A full hour on a day relative to today; 24 is midnight at the end of the day. */
    private fun at(day: Long, hour: Int): Instant {
        val date = LocalDate.now(clock).plusDays(day)
        val start = if (hour == 24) date.plusDays(1).atStartOfDay() else date.atTime(hour, 0)
        return start.atZone(clock.zone).toInstant()
    }

    private companion object {
        /** Between the creation of something and its approval or cancellation. */
        val DECISION_TIME: Duration = Duration.ofHours(6)
    }
}
