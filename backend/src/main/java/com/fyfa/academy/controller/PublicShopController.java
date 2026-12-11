package com.fyfa.academy.controller;

import com.fyfa.academy.model.Facility;
import com.fyfa.academy.model.Product;
import com.fyfa.academy.model.ProductImage;
import com.fyfa.academy.model.ShopSettings;
import com.fyfa.academy.repository.FacilityRepository;
import com.fyfa.academy.service.ProductService;
import com.fyfa.academy.service.ShopSettingsService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.CacheControl;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.Duration;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/**
 * Cửa hàng trên trang chủ – KHÔNG cần đăng nhập để xem.
 * Đặt hàng và xem đơn của mình ở /api/account (phải đăng nhập, xem AccountController).
 */
@RestController
@RequestMapping("/api/public/shop")
@RequiredArgsConstructor
public class PublicShopController {

    private final ProductService productService;
    private final ShopSettingsService settingsService;
    private final FacilityRepository facilityRepository;

    /** Sản phẩm đang bán + những gì khách cần để đặt hàng (sân nhận hàng, phí giao, tài khoản chuyển khoản) */
    @GetMapping
    public Map<String, Object> shop() {
        ShopSettings s = settingsService.get();
        Map<String, Object> out = new LinkedHashMap<>();
        out.put("enabled", s.isEnabled());
        out.put("products", s.isEnabled() ? productService.listActive().stream().map(PublicShopController::publicProduct).toList() : List.of());
        out.put("allowShipping", s.isAllowShipping());
        out.put("shippingFee", s.getShippingFee());
        out.put("freeShipFrom", s.getFreeShipFrom());
        out.put("note", s.getNote());
        out.put("transfer", s.hasBank());
        out.put("bank", s.hasBank() ? bank(s) : null);
        out.put("facilities", facilityRepository.findAll().stream()
                .sorted(Comparator.comparing((Facility f) -> f.getDisplayOrder() == null ? Integer.MAX_VALUE : f.getDisplayOrder()))
                .map(Facility::getName).toList());
        return out;
    }

    /** Ảnh sản phẩm. Ảnh của một id không bao giờ đổi nên cho trình duyệt lưu lại. */
    @GetMapping("/images/{id}")
    public ResponseEntity<byte[]> image(@PathVariable("id") String id) {
        ProductImage img = productService.getImage(id);
        return ResponseEntity.ok()
                .contentType(MediaType.parseMediaType(img.getContentType()))
                .header("X-Content-Type-Options", "nosniff")
                .cacheControl(CacheControl.maxAge(Duration.ofDays(30)).cachePublic())
                .body(img.getData());
    }

    private static Map<String, Object> publicProduct(Product p) {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("id", p.getId());
        m.put("name", p.getName());
        m.put("category", p.getCategory());
        m.put("description", p.getDescription());
        m.put("price", p.getPrice());
        m.put("salePrice", p.getSalePrice());
        m.put("imageIds", p.getImageIds());
        m.put("variants", p.getVariants());
        m.put("ageGroups", p.getAgeGroups() == null ? List.of() : p.getAgeGroups());
        m.put("createdAt", p.getCreatedAt());
        m.put("featured", p.isFeatured());
        m.put("soldCount", p.getSoldCount());
        return m;
    }

    static Map<String, Object> bank(ShopSettings s) {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("bankCode", s.getBankCode());
        m.put("bankName", s.getBankName());
        m.put("accountNumber", s.getAccountNumber());
        m.put("accountName", s.getAccountName());
        return m;
    }
}
