package com.fyfa.academy.controller;

import com.fyfa.academy.dto.request.CreateUserRequest;
import com.fyfa.academy.dto.request.UpdateUserRequest;
import com.fyfa.academy.dto.response.UserResponse;
import com.fyfa.academy.model.Role;
import com.fyfa.academy.model.User;
import com.fyfa.academy.service.UserService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

/** Quản lý tài khoản – ADMIN và MANAGER (MANAGER bị giới hạn trong UserService). */
@RestController
@RequestMapping("/api/admin/users")
@RequiredArgsConstructor
public class AdminUserController {

    private final UserService userService;

    @GetMapping
    public List<UserResponse> list(@AuthenticationPrincipal User actor, @RequestParam(required = false) Role role) {
        return userService.list(actor, role);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public UserResponse create(@AuthenticationPrincipal User actor, @Valid @RequestBody CreateUserRequest request) {
        return userService.create(actor, request);
    }

    @PutMapping("/{id}")
    public UserResponse update(@AuthenticationPrincipal User actor, @PathVariable String id,
                               @Valid @RequestBody UpdateUserRequest request) {
        return userService.update(actor, id, request);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@AuthenticationPrincipal User actor, @PathVariable String id) {
        userService.delete(actor, id);
    }
}
