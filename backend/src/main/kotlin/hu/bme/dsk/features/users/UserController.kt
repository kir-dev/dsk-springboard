package hu.bme.dsk.features.users

import hu.bme.dsk.security.access.AdminOnly
import hu.bme.dsk.security.access.CurrentUserService
import hu.bme.dsk.shared.PageResponse
import io.swagger.v3.oas.annotations.Operation
import io.swagger.v3.oas.annotations.tags.Tag
import org.springframework.web.bind.annotation.GetMapping
import org.springframework.web.bind.annotation.PathVariable
import org.springframework.web.bind.annotation.PutMapping
import org.springframework.web.bind.annotation.RequestBody
import org.springframework.web.bind.annotation.RequestMapping
import org.springframework.web.bind.annotation.RequestParam
import org.springframework.web.bind.annotation.RestController
import java.util.UUID

@RestController
@Tag(name = "Users")
@RequestMapping("/api")
class UserController(
    private val userService: UserService,
    private val currentUserService: CurrentUserService,
) {

    @GetMapping("/users/me")
    @Operation(summary = "The logged in user, or 401 for a guest")
    fun getCurrentUser(): CurrentUserDto = CurrentUserDto(currentUserService.requireUser())

    @AdminOnly
    @GetMapping("/admin/users")
    @Operation(summary = "List everybody who has ever logged in")
    fun getUsers(
        @RequestParam(required = false) q: String?,
        @RequestParam(required = false) role: UserRole?,
        @RequestParam(defaultValue = "0") page: Int,
        @RequestParam(defaultValue = "20") size: Int,
    ): PageResponse<ManagedUserDto> = userService.findUsers(q, role, page, size)

    @AdminOnly
    @PutMapping("/admin/users/{userId}/roles")
    @Operation(summary = "Replace the roles of a user; an office always comes with MEMBER")
    fun updateRoles(@PathVariable userId: UUID, @RequestBody dto: UpdateRolesDto): ManagedUserDto =
        userService.updateRoles(userId, dto.roles)
}
