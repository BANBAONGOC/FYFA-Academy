package com.fyfa.academy.dto.request;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import lombok.Data;

/** Người dùng tự khai thông tin của mình trong Tài khoản (dùng khi mua hàng). */
@Data
public class ProfileRequest {

    @NotBlank(message = "Vui lòng nhập họ tên")
    @Size(max = 100, message = "Họ tên tối đa 100 ký tự")
    private String fullName;

    @Pattern(regexp = "^$|^0\\d{9}$", message = "Số điện thoại gồm 10 số, bắt đầu bằng 0")
    private String phone;

    @Email(message = "Email không hợp lệ")
    @Size(max = 100, message = "Email tối đa 100 ký tự")
    private String email;

    @NotBlank(message = "Vui lòng nhập địa chỉ")
    @Size(min = 8, max = 300, message = "Địa chỉ cần ghi rõ số nhà, đường, phường, quận (8–300 ký tự)")
    private String address;
}
