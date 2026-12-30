package hu.bme.dsk.features.users

enum class UserRole(
    /** Shown to users in the event log. The database and the API use the name of the constant. */
    val label: String,
) {
    /** Implied for everybody who has logged in. It cannot be granted or taken away. */
    MEMBER("tag"),
    EQUIPMENT_RENTER("sporteszköz felelős"),
    GYM_RENTER("gym felelős"),
    BLOGGER("hír felelős"),

    /** Includes every other role. */
    ADMIN("admin"),
}
