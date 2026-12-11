package com.fyfa.academy.model;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.springframework.data.annotation.CreatedDate;
import org.springframework.data.annotation.Id;
import org.springframework.data.annotation.LastModifiedDate;
import org.springframework.data.mongodb.core.mapping.Document;

import java.time.Instant;
import java.util.ArrayList;
import java.util.List;

/**
 * Sản phẩm bán ở mục Cửa hàng trên trang chủ.
 * Mỗi sản phẩm có một hoặc nhiều lựa chọn (size); sản phẩm không có size dùng một lựa chọn có size = "".
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Document(collection = "products")
public class Product {

    @Id
    private String id;

    private String name;

    /** JERSEY | UNIFORM | SHOES | BALL | ACCESSORY | OTHER */
    private String category;

    private String description;

    /** Giá gốc (VNĐ) */
    private long price;

    /** Giá khuyến mãi (VNĐ); 0 = không khuyến mãi */
    private long salePrice;

    /** Ảnh sản phẩm (ProductImage.id), ảnh đầu là ảnh đại diện */
    @Builder.Default
    private List<String> imageIds = new ArrayList<>();

    @Builder.Default
    private List<Variant> variants = new ArrayList<>();

    /** Lứa tuổi phù hợp: U7 (5–7 tuổi), U10 (8–10), U13 (11–13), U15 (14–15). Để trống = mọi lứa tuổi. */
    @Builder.Default
    private List<String> ageGroups = new ArrayList<>();

    /** Hiện trên trang chủ */
    private boolean active;

    /** Đưa lên đầu danh sách, có nhãn "Nổi bật" */
    private boolean featured;

    /** Tổng số đã đặt (không tính đơn đã hủy) */
    private int soldCount;

    private String updatedBy;

    @CreatedDate
    private Instant createdAt;

    @LastModifiedDate
    private Instant updatedAt;

    /** Giá khách trả */
    public long effectivePrice() {
        return salePrice > 0 && salePrice < price ? salePrice : price;
    }

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    public static class Variant {
        /** VD: "S", "M", "Size 34"; "" nếu sản phẩm không chia size */
        private String size;
        /** Số lượng còn trong kho */
        private int stock;
    }
}
