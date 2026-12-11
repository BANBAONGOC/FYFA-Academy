package com.fyfa.academy.controller;

import com.fyfa.academy.dto.request.HomeEventRequest;
import com.fyfa.academy.model.HomeEvent;
import com.fyfa.academy.model.User;
import com.fyfa.academy.service.HomeEventService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

/** Quản lý thông báo hoạt động trên trang chủ – chỉ ADMIN (chặn trong SecurityConfig). */
@RestController
@RequestMapping("/api/home-events")
@RequiredArgsConstructor
public class HomeEventController {

    private final HomeEventService service;

    @GetMapping
    public List<HomeEvent> list() {
        return service.list();
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public HomeEvent create(@AuthenticationPrincipal User actor, @Valid @RequestBody HomeEventRequest req) {
        return service.create(actor, req);
    }

    @PutMapping("/{id}")
    public HomeEvent update(@AuthenticationPrincipal User actor, @PathVariable("id") String id, @Valid @RequestBody HomeEventRequest req) {
        return service.update(actor, id, req);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable("id") String id) {
        service.delete(id);
    }
}
