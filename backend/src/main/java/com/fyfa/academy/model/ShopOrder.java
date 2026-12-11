package com.fyfa.academy.model;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.springframework.data.annotation.CreatedDate;
import org.springframework.data.annotation.Id;
import org.springframework.data.annotation.LastModifiedDate;
import org.springframework.data.mongodb.core.index.Indexed;
import org.springframework.data.mongodb.core.mapping.Document;

import java.time.Instant;
import java.util.ArrayList;
import java.util.List;

/** Đơn hàng khách đặt ở mục Cửa hàng trên trang chủ. */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Document(collection = "shop_orders")
public class ShopOrder {

    @Id
    private String id;

    /** Mã đơn cho khách, VD: FY261210-7K3Q. Dùng làm nội dung chuyển khoản. */
    @Indexed(unique = true)
    private String code;

    /** Tài khoản đặt hàng */
    @Indexed
    private String userId;

    private String customerName;
    private String phone;
    private String email;

    /** PICKUP (nhận tại sân) | SHIP (giao tận nơi) */
    private String delivery;
    /** Sân nhận hàng khi delivery = PICKUP */
    private String facilityName;
    /** Địa chỉ giao khi delivery = SHIP */
    private String address;

    /** Lời nhắn của khách */
    private String note;
    /** Ghi chú nội bộ của trung tâm, khách không thấy */
    private String adminNote;

    @Builder.Default
    private List<Item> items = new ArrayList<>();

    private long subtotal;
    private long shippingFee;
    private long total;

    /** CASH (trả khi nhận hàng) | TRANSFER (chuyển khoản) */
    private String paymentMethod;

    /** NEW | CONFIRMED | DELIVERING | COMPLETED | CANCELLED */
    private String status;

    private boolean paid;
    private Instant paidAt;
    /** Cách thực tế đã trả: CASH | TRANSFER */
    private String paidMethod;

    private Instant cancelledAt;
    private String handledBy;

    @CreatedDate
    private Instant createdAt;

    @LastModifiedDate
    private Instant updatedAt;

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    public static class Item {
        private String productId;
        private String name;
        private String size;
        private String imageId;
        /** Đơn giá lúc đặt */
        private long price;
        private int quantity;
    }
}
