package com.fyfa.academy.service;

import com.fyfa.academy.dto.request.ShopSettingsRequest;
import com.fyfa.academy.model.ShopSettings;
import com.fyfa.academy.model.User;
import com.fyfa.academy.repository.ShopSettingsRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

/** Cài đặt cửa hàng: bật / tắt, tài khoản nhận chuyển khoản, phí giao hàng. Chỉ ADMIN sửa. */
@Service
@RequiredArgsConstructor
public class ShopSettingsService {

    private final ShopSettingsRepository repository;

    public ShopSettings get() {
        return repository.findById(ShopSettings.MAIN_ID).orElseGet(() ->
                ShopSettings.builder().id(ShopSettings.MAIN_ID).enabled(false).allowShipping(false).build());
    }

    public ShopSettings update(User actor, ShopSettingsRequest req) {
        String bankCode = blank(req.getBankCode());
        String account = blank(req.getAccountNumber());
        if ((bankCode == null) != (account == null)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Nhập đủ cả ngân hàng và số tài khoản, hoặc để trống cả hai");
        }
        ShopSettings s = get();
        s.setEnabled(req.isEnabled());
        s.setBankCode(bankCode == null ? null : bankCode.toUpperCase());
        s.setBankName(blank(req.getBankName()));
        s.setAccountNumber(account);
        s.setAccountName(req.getAccountName() == null || req.getAccountName().isBlank() ? null : req.getAccountName().trim().toUpperCase());
        s.setAllowShipping(req.isAllowShipping());
        s.setShippingFee(req.getShippingFee());
        s.setFreeShipFrom(req.getFreeShipFrom());
        s.setNote(blank(req.getNote()));
        s.setUpdatedBy(actor.getFullName());
        return repository.save(s);
    }

    private static String blank(String v) {
        return v == null || v.isBlank() ? null : v.trim();
    }
}
