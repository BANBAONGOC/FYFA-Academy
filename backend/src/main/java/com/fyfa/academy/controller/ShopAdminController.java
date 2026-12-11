package com.fyfa.academy.controller;

import com.fyfa.academy.dto.request.OrderStatusRequest;
import com.fyfa.academy.dto.request.ProductRequest;
import com.fyfa.academy.dto.request.ShopSettingsRequest;
import com.fyfa.academy.model.Product;
import com.fyfa.academy.model.ShopOrder;
import com.fyfa.academy.model.ShopSettings;
import com.fyfa.academy.model.User;
import com.fyfa.academy.service.ProductService;
import com.fyfa.academy.service.ShopOrderService;
import com.fyfa.academy.service.ShopSettingsService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.time.YearMonth;
import java.util.List;
import java.util.Map;

/** Quản lý Cửa hàng: sản phẩm, đơn hàng, cài đặt – chỉ ADMIN (chặn trong SecurityConfig). */
@RestController
@RequestMapping("/api/shop")
@RequiredArgsConstructor
public class ShopAdminController {

    private final ProductService productService;
    private final ShopOrderService orderService;
    private final ShopSettingsService settingsService;

    // ----- Sản phẩm -----

    @GetMapping("/products")
    public List<Product> products() {
        return productService.listAll();
    }

    @PostMapping("/products")
    @ResponseStatus(HttpStatus.CREATED)
    public Product create(@AuthenticationPrincipal User actor, @Valid @RequestBody ProductRequest request) {
        return productService.create(actor, request);
    }

    @PutMapping("/products/{id}")
    public Product update(@AuthenticationPrincipal User actor, @PathVariable String id, @Valid @RequestBody ProductRequest request) {
        return productService.update(actor, id, request);
    }

    @DeleteMapping("/products/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable String id) {
        productService.delete(id);
    }

    /** Tải ảnh sản phẩm; trả về { id } để gắn vào sản phẩm khi lưu */
    @PostMapping(value = "/images", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public Map<String, String> uploadImage(@RequestParam("file") MultipartFile file) {
        return Map.of("id", productService.addImage(file));
    }

    // ----- Đơn hàng -----

    /** ?month=2026-12&status=NEW&q=... */
    @GetMapping("/orders")
    public List<ShopOrder> orders(@RequestParam(required = false) @DateTimeFormat(pattern = "yyyy-MM") YearMonth month,
                                  @RequestParam(required = false) String status,
                                  @RequestParam(required = false) String q) {
        return orderService.list(month, status, q);
    }

    @GetMapping("/orders/summary")
    public Map<String, Object> summary(@RequestParam(required = false) @DateTimeFormat(pattern = "yyyy-MM") YearMonth month) {
        return orderService.summary(month);
    }

    /** body: { status?, adminNote? } */
    @PatchMapping("/orders/{id}")
    public ShopOrder updateStatus(@AuthenticationPrincipal User actor, @PathVariable String id, @Valid @RequestBody OrderStatusRequest request) {
        return orderService.updateStatus(actor, id, request);
    }

    /** body: { method: "CASH" | "TRANSFER" } */
    @PostMapping("/orders/{id}/paid")
    public ShopOrder paid(@AuthenticationPrincipal User actor, @PathVariable String id, @Valid @RequestBody(required = false) OrderStatusRequest request) {
        return orderService.setPaid(actor, id, true, request == null ? null : request.getMethod());
    }

    @PostMapping("/orders/{id}/unpaid")
    public ShopOrder unpaid(@AuthenticationPrincipal User actor, @PathVariable String id) {
        return orderService.setPaid(actor, id, false, null);
    }

    // ----- Cài đặt -----

    @GetMapping("/settings")
    public ShopSettings settings() {
        return settingsService.get();
    }

    @PutMapping("/settings")
    public ShopSettings updateSettings(@AuthenticationPrincipal User actor, @Valid @RequestBody ShopSettingsRequest request) {
        return settingsService.update(actor, request);
    }
}
