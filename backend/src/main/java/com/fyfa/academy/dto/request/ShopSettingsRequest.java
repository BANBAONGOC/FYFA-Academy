package com.fyfa.academy.dto.request;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import lombok.Data;

@Data
public class ShopSettingsRequest {

    private boolean enabled;

    @Pattern(regexp = "^$|^[A-Za-z0-9]{2,12}$", message = "Mã ngân hàng không hợp lệ")
    private String bankCode;

    @Size(max = 100)
    private String bankName;

    @Pattern(regexp = "^$|^[0-9]{4,20}$", message = "Số tài khoản chỉ gồm 4–20 chữ số")
    private String accountNumber;

    @Size(max = 100, message = "Tên chủ tài khoản tối đa 100 ký tự")
    private String accountName;

    private boolean allowShipping;

    @Min(value = 0, message = "Phí giao hàng không được âm")
    @Max(value = 10_000_000L, message = "Phí giao hàng quá lớn")
    private long shippingFee;

    @Min(value = 0, message = "Mức miễn phí giao không được âm")
    @Max(value = 1_000_000_000L)
    private long freeShipFrom;

    @Size(max = 300, message = "Ghi chú tối đa 300 ký tự")
    private String note;
}
