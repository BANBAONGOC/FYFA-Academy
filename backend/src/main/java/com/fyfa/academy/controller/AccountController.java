package com.fyfa.academy.controller;

import com.fyfa.academy.dto.request.ProfileRequest;
import com.fyfa.academy.dto.request.ShopOrderRequest;
import com.fyfa.academy.dto.response.UserResponse;
import com.fyfa.academy.model.ShopOrder;
import com.fyfa.academy.model.ShopSettings;
import com.fyfa.academy.model.User;
import com.fyfa.academy.service.AccountService;
import com.fyfa.academy.service.ShopOrderService;
import com.fyfa.academy.service.ShopSettingsService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/**
 * Tài khoản của người đang đăng nhập (mọi vai trò): thông tin cá nhân, địa chỉ, đặt hàng và đơn hàng của mình.
 */
@RestController
@RequestMapping("/api/account")
@RequiredArgsConstructor
public class AccountController {

    private final AccountService accountService;
    private final ShopOrderService orderService;
    private final ShopSettingsService settingsService;

    @GetMapping("/profile")
    public UserResponse profile(@AuthenticationPrincipal User user) {
        return UserResponse.from(user);
    }

    /** body: { fullName, phone, email, address } */
    @PutMapping("/profile")
    public UserResponse updateProfile(@AuthenticationPrincipal User user, @Valid @RequestBody ProfileRequest request) {
        return accountService.updateProfile(user, request);
    }

    @GetMapping("/orders")
    public List<Map<String, Object>> myOrders(@AuthenticationPrincipal User user) {
        ShopSettings s = settingsService.get();
        return orderService.listMine(user).stream().map(o -> view(o, s)).toList();
    }

    @PostMapping("/orders")
    @ResponseStatus(HttpStatus.CREATED)
    public Map<String, Object> placeOrder(@AuthenticationPrincipal User user, @Valid @RequestBody ShopOrderRequest body,
                                          HttpServletRequest request) {
        return view(orderService.place(user, body, request.getRemoteAddr()), settingsService.get());
    }

    /** Thông tin đơn người mua được xem: không có ghi chú nội bộ, người xử lý */
    private static Map<String, Object> view(ShopOrder o, ShopSettings s) {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("id", o.getId());
        m.put("code", o.getCode());
        m.put("customerName", o.getCustomerName());
        m.put("phone", o.getPhone());
        m.put("delivery", o.getDelivery());
        m.put("facilityName", o.getFacilityName());
        m.put("address", o.getAddress());
        m.put("note", o.getNote());
        m.put("items", o.getItems());
        m.put("subtotal", o.getSubtotal());
        m.put("shippingFee", o.getShippingFee());
        m.put("total", o.getTotal());
        m.put("paymentMethod", o.getPaymentMethod());
        m.put("status", o.getStatus());
        m.put("paid", o.isPaid());
        m.put("createdAt", o.getCreatedAt());
        boolean waitingTransfer = "TRANSFER".equals(o.getPaymentMethod()) && !o.isPaid() && !"CANCELLED".equals(o.getStatus());
        m.put("bank", waitingTransfer && s.hasBank() ? PublicShopController.bank(s) : null);
        return m;
    }
}
