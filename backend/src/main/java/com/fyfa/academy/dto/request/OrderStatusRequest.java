package com.fyfa.academy.dto.request;

import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import lombok.Data;

@Data
public class OrderStatusRequest {

    @Pattern(regexp = "NEW|CONFIRMED|DELIVERING|COMPLETED|CANCELLED", message = "Trạng thái không hợp lệ")
    private String status;

    /** Chỉ dùng khi đánh dấu đã thanh toán: CASH | TRANSFER */
    @Pattern(regexp = "^$|CASH|TRANSFER", message = "Cách thanh toán không hợp lệ")
    private String method;

    @Size(max = 500, message = "Ghi chú tối đa 500 ký tự")
    private String adminNote;
}
