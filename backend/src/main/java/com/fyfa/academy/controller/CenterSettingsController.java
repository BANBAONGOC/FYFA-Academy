package com.fyfa.academy.controller;

import com.fyfa.academy.dto.request.CenterSettingsRequest;
import com.fyfa.academy.model.CenterSettings;
import com.fyfa.academy.model.User;
import com.fyfa.academy.service.CenterSettingsService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

/** Thông tin trung tâm. GET: nhân viên — PUT: chỉ ADMIN. */
@RestController
@RequestMapping("/api/settings")
@RequiredArgsConstructor
public class CenterSettingsController {

    private final CenterSettingsService service;

    @GetMapping
    public CenterSettings get() {
        return service.get();
    }

    @PutMapping
    public CenterSettings update(@AuthenticationPrincipal User actor, @Valid @RequestBody CenterSettingsRequest request) {
        return service.update(actor, request);
    }
}
