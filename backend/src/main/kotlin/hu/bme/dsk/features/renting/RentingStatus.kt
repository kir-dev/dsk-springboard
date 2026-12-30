package hu.bme.dsk.features.renting

enum class RentingStatus(
    /** Used in the event log. */
    val label: String,
) {
    REQUESTED("kérve"),
    ACCEPTED("elfogadva"),
    REJECTED("elutasítva"),
    ISSUED("kiadva"),
    RETURNED("visszahozva"),
    CANCELLED("visszavonva"),
    ;

    /** The steps a manager can take from here. */
    val managerSteps: Set<RentingStatus>
        get() = when (this) {
            REQUESTED -> setOf(ACCEPTED, REJECTED)
            // Cancelling is for the case when the item breaks or the user never comes for it.
            ACCEPTED -> setOf(ISSUED, CANCELLED)
            ISSUED -> setOf(RETURNED)
            REJECTED, RETURNED, CANCELLED -> emptySet()
        }

    /** The user can take the request back until the items are handed over. */
    val cancellable: Boolean
        get() = this == REQUESTED || this == ACCEPTED

    companion object {
        /** Live rentings keep their items reserved. */
        val LIVE: Set<RentingStatus> = setOf(REQUESTED, ACCEPTED, ISSUED)
    }
}
