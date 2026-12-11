package com.fyfa.academy.dto.request;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import lombok.Data;

import java.util.ArrayList;
import java.util.List;

/**
 * Đặt hàng từ trang chủ – phải đăng nhập. Họ tên, số điện thoại, địa chỉ lấy từ Tài khoản người đặt.
 * Giá do máy chủ tính lại, không lấy từ trình duyệt.
 */
@Data
public class ShopOrderRequest {

    @Pattern(regexp = "PICKUP|SHIP", message = "Cách nhận hàng không hợp lệ")
    private String delivery = "PICKUP";

    @Size(max = 200)
    private String facilityName;

    @Size(max = 500, message = "Lời nhắn tối đa 500 ký tự")
    private String note;

    @Pattern(regexp = "CASH|TRANSFER", message = "Cách thanh toán không hợp lệ")
    private String paymentMethod = "CASH";

    @NotEmpty(message = "Giỏ hàng đang trống")
    @Size(max = 20, message = "Mỗi đơn tối đa 20 dòng sản phẩm")
    private List<@Valid Line> items = new ArrayList<>();

    @Data
    public static class Line {
        @NotBlank(message = "Sản phẩm không hợp lệ")
        @Size(max = 64)
        private String productId;

        @Size(max = 20)
        private String size;

        @Min(value = 1, message = "Số lượng tối thiểu là 1")
        @Max(value = 50, message = "Mỗi sản phẩm tối đa 50 cái mỗi đơn")
        private int quantity;
    }
}
