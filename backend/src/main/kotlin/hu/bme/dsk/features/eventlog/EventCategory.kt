package hu.bme.dsk.features.eventlog

import hu.bme.dsk.features.users.UserRole

enum class EventCategory(
    /** Who manages this area, and may therefore see every event of it. Admins see everything. */
    val managerRole: UserRole,
) {
    LOGIN(UserRole.ADMIN),
    USER(UserRole.ADMIN),
    NEWS(UserRole.BLOGGER),
    FAQ(UserRole.ADMIN),
    EQUIPMENT(UserRole.EQUIPMENT_RENTER),
    RENTING(UserRole.EQUIPMENT_RENTER),
    GYM(UserRole.GYM_RENTER),
}
