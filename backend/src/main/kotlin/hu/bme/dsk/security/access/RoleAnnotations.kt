package hu.bme.dsk.security.access

import org.springframework.security.access.prepost.PreAuthorize

// Put these on a controller or on one of its methods. Admins pass every check, see UserEntity.effectiveRoles.

@Target(AnnotationTarget.CLASS, AnnotationTarget.FUNCTION)
@PreAuthorize("hasRole('ADMIN')")
annotation class AdminOnly

@Target(AnnotationTarget.CLASS, AnnotationTarget.FUNCTION)
@PreAuthorize("hasRole('EQUIPMENT_RENTER')")
annotation class EquipmentManagerOnly

@Target(AnnotationTarget.CLASS, AnnotationTarget.FUNCTION)
@PreAuthorize("hasRole('GYM_RENTER')")
annotation class GymManagerOnly

@Target(AnnotationTarget.CLASS, AnnotationTarget.FUNCTION)
@PreAuthorize("hasRole('BLOGGER')")
annotation class BloggerOnly
