package com.fyfa.academy.model;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.springframework.data.annotation.Id;
import org.springframework.data.annotation.LastModifiedDate;
import org.springframework.data.mongodb.core.mapping.Document;

import java.time.Instant;

/** Cài đặt cửa hàng (một bản ghi duy nhất, id = "main"). */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Document(collection = "shop_settings")
public class ShopSettings {

    public static final String MAIN_ID = "main";

    @Id
    private String id;

    /** Bật thì khách mới đặt hàng được; tắt thì mục Cửa hàng ẩn khỏi trang chủ */
    private boolean enabled;

    /** Mã ngân hàng theo VietQR, VD: VCB, MB, TCB */
    private String bankCode;
    private String bankName;
    private String accountNumber;
    private String accountName;

    /** Cho phép giao tận nơi */
    private boolean allowShipping;
    /** Phí giao hàng (VNĐ) */
    private long shippingFee;
    /** Đơn từ số tiền này được miễn phí giao; 0 = không miễn */
    private long freeShipFrom;

    /** Ghi chú hiện ở bước đặt hàng, VD: "Nhận hàng tại sân vào buổi tập cuối tuần" */
    private String note;

    private String updatedBy;

    @LastModifiedDate
    private Instant updatedAt;

    public boolean hasBank() {
        return bankCode != null && !bankCode.isBlank() && accountNumber != null && !accountNumber.isBlank();
    }
}
