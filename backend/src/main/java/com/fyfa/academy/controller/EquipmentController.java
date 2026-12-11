package com.fyfa.academy.controller;

import com.fyfa.academy.dto.request.EquipmentRequest;
import com.fyfa.academy.model.Equipment;
import com.fyfa.academy.model.User;
import com.fyfa.academy.service.EquipmentService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

/** Đồ tập theo sân. GET: ADMIN, MANAGER, COACH (chỉ sân trong phạm vi) — thêm/sửa/xóa: ADMIN, MANAGER (chặn trong SecurityConfig). */
@RestController
@RequestMapping("/api/equipment")
@RequiredArgsConstructor
public class EquipmentController {

    private final EquipmentService equipmentService;

    @GetMapping
    public List<Equipment> list(@AuthenticationPrincipal User actor, @RequestParam(required = false) String field) {
        return equipmentService.list(actor, field);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public Equipment create(@AuthenticationPrincipal User actor, @Valid @RequestBody EquipmentRequest request) {
        return equipmentService.create(actor, request);
    }

    @PutMapping("/{id}")
    public Equipment update(@AuthenticationPrincipal User actor, @PathVariable String id,
                            @Valid @RequestBody EquipmentRequest request) {
        return equipmentService.update(actor, id, request);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@AuthenticationPrincipal User actor, @PathVariable String id) {
        equipmentService.delete(actor, id);
    }
}
