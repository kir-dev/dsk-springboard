package hu.bme.dsk.features.gymbooking

import hu.bme.dsk.features.eventlog.EventCategory
import hu.bme.dsk.features.eventlog.EventLogService
import hu.bme.dsk.features.users.UserContactDto
import hu.bme.dsk.features.users.UserEntity
import hu.bme.dsk.features.users.UserRole
import hu.bme.dsk.security.access.CurrentUserService
import hu.bme.dsk.shared.PageResponse
import hu.bme.dsk.shared.Period
import hu.bme.dsk.shared.PeriodPolicy
import hu.bme.dsk.shared.config.DskProperties
import hu.bme.dsk.shared.containsIgnoreCase
import hu.bme.dsk.shared.errors.conflict
import hu.bme.dsk.shared.errors.notFound
import hu.bme.dsk.shared.pageRequest
import org.springframework.dao.DataIntegrityViolationException
import org.springframework.data.domain.Sort
import org.springframework.data.jpa.domain.Specification
import org.springframework.data.repository.findByIdOrNull
import org.springframework.stereotype.Service
import org.springframework.transaction.annotation.Transactional
import java.time.Clock
import java.time.LocalDate
import java.util.UUID

@Service
class ReservationService(
    private val reservationRepository: ReservationRepository,
    private val reservationPolicy: ReservationPolicy,
    private val periodPolicy: PeriodPolicy,
    private val currentUserService: CurrentUserService,
    private val eventLogService: EventLogService,
    private val properties: DskProperties,
    private val clock: Clock,
) {

    @Transactional(readOnly = true)
    fun getWeek(from: LocalDate): GymCalendarDto {
        val user = currentUserService.findUser()
        val manager = user?.isManager() ?: false
        val week = Period(
            from.atStartOfDay(clock.zone).toInstant(),
            from.plusDays(7).atStartOfDay(clock.zone).toInstant(),
        )
        return GymCalendarDto(
            from = from,
            rules = GymRulesDto(
                openTime = properties.openingHours.open,
                closeTime = properties.openingHours.close,
                stepMinutes = properties.openingHours.step.toMinutes(),
                maxDurationMinutes = properties.gym.maxDuration.toMinutes(),
                firstBookableDay = reservationPolicy.firstBookableDay(manager),
                lastBookableDay = reservationPolicy.lastBookableDay(),
            ),
            slots = reservationRepository.findBookedBetween(week.start, week.end).map {
                val own = it.creatingUser == user
                GymSlotDto(
                    title = it.title,
                    startTime = it.startTime,
                    endTime = it.endTime,
                    own = own,
                    reservationId = if (own || manager) it.id else null,
                    user = if (manager) UserContactDto(it.creatingUser) else null,
                )
            },
        )
    }

    @Transactional
    fun book(title: String, period: Period): ReservationDto {
        val user = currentUserService.requireUser()
        reservationPolicy.requireBookable(period, manager = user.isManager())
        requireFree(period, except = null)
        val reservation = saveSlot(
            ReservationEntity(user, title.trim(), period.start, period.end, createdAt = periodPolicy.now()),
        )
        eventLogService.recordOwn(user, EventCategory.GYM, "Foglalás: ${periodPolicy.format(period)}")
        return ReservationDto(reservation, periodPolicy.now())
    }

    @Transactional(readOnly = true)
    fun findOwn(page: Int, size: Int): PageResponse<ReservationDto> {
        val reservations = reservationRepository.findAllByCreatingUserId(
            currentUserService.requireUser().id,
            pageRequest(page, size, NEWEST_FIRST),
        )
        return PageResponse.of(reservations) { ReservationDto(it, periodPolicy.now()) }
    }

    @Transactional
    fun cancelOwn(id: UUID): ReservationDto {
        val user = currentUserService.requireUser()
        // Somebody else's booking looks exactly like a missing one.
        val reservation = reservationRepository.findByIdAndCreatingUserId(id, user.id) ?: throw notFound(NOT_FOUND)
        if (!reservation.isCancellableByOwner(periodPolicy.now())) {
            throw conflict("Ez a foglalás már nem vonható vissza.")
        }
        reservation.status = ReservationStatus.CANCELLED
        eventLogService.recordOwn(user, EventCategory.GYM, cancelMessage(reservation))
        return ReservationDto(reservation, periodPolicy.now())
    }

    // The rest is for managers, the controller checks the role.

    @Transactional(readOnly = true)
    fun findAll(status: ReservationStatus?, query: String?, page: Int, size: Int): PageResponse<ManagedReservationDto> {
        val filter = Specification<ReservationEntity> { root, _, cb ->
            val conditions = buildList {
                if (status != null) add(cb.equal(root.get<ReservationStatus>("status"), status))
                if (!query.isNullOrBlank()) {
                    val user = root.join<ReservationEntity, UserEntity>("creatingUser")
                    add(
                        cb.or(
                            cb.containsIgnoreCase(user.get("displayName"), query),
                            cb.containsIgnoreCase(user.get("email"), query),
                        ),
                    )
                }
            }
            cb.and(*conditions.toTypedArray())
        }
        val reservations = reservationRepository.findAll(filter, pageRequest(page, size, NEWEST_FIRST))
        return PageResponse.of(reservations) { ManagedReservationDto(it, periodPolicy.now()) }
    }

    @Transactional
    fun update(id: UUID, title: String, period: Period): ManagedReservationDto {
        val manager = currentUserService.requireUser()
        val reservation = requireEditable(id)
        val before = reservation.period
        val oldTitle = reservation.title
        reservationPolicy.requireMovable(from = before, to = period)
        requireFree(period, except = reservation)

        reservation.period = period
        reservation.title = title.trim()
        saveSlot(reservation)
        eventLogService.recordManaged(
            manager,
            EventCategory.GYM,
            "Módosított foglalás: ${periodPolicy.format(before)} -> ${periodPolicy.format(period)}" +
                if (reservation.title == oldTitle) "" else ", cím: $oldTitle -> ${reservation.title}",
            affected = reservation.creatingUser,
        )
        return ManagedReservationDto(reservation, periodPolicy.now())
    }

    @Transactional
    fun cancelAny(id: UUID): ManagedReservationDto {
        val manager = currentUserService.requireUser()
        val reservation = requireEditable(id)
        reservation.status = ReservationStatus.CANCELLED
        eventLogService.recordManaged(
            manager,
            EventCategory.GYM,
            cancelMessage(reservation),
            affected = reservation.creatingUser,
        )
        return ManagedReservationDto(reservation, periodPolicy.now())
    }

    private fun requireEditable(id: UUID): ReservationEntity {
        val reservation = reservationRepository.findByIdOrNull(id) ?: throw notFound(NOT_FOUND)
        if (!reservation.isEditableByManager(periodPolicy.now())) {
            throw conflict("Lezárult vagy visszavont foglalás nem módosítható.")
        }
        return reservation
    }

    private fun cancelMessage(reservation: ReservationEntity) =
        "Visszavont foglalás: ${periodPolicy.format(reservation.period)}"

    private fun requireFree(period: Period, except: ReservationEntity?) {
        val taken = reservationRepository.findBookedBetween(period.start, period.end).any { it != except }
        if (taken) throw conflict(TAKEN)
    }

    /** The database forbids overlaps as well, which decides between two bookings sent at the same moment. */
    private fun saveSlot(reservation: ReservationEntity): ReservationEntity = try {
        reservationRepository.saveAndFlush(reservation)
    } catch (_: DataIntegrityViolationException) {
        throw conflict(TAKEN)
    }

    private fun UserEntity.isManager() = hasRole(UserRole.GYM_RENTER)

    private companion object {
        const val NOT_FOUND = "A foglalás nem található."
        const val TAKEN = "Ez az időpont már foglalt."
        val NEWEST_FIRST: Sort = Sort.by("startTime").descending()
    }
}
