package com.fyfa.academy.service;

import com.fyfa.academy.dto.request.ProfileRequest;
import com.fyfa.academy.dto.response.UserResponse;
import com.fyfa.academy.model.Role;
import com.fyfa.academy.model.User;
import com.fyfa.academy.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

/** Tài khoản của chính người đang đăng nhập: xem và khai thông tin cá nhân, địa chỉ. */
@Service
@RequiredArgsConstructor
public class AccountService {

    private final UserRepository userRepository;

    /** Đủ thông tin để mua hàng: họ tên, số điện thoại, địa chỉ */
    public static boolean canBuy(User u) {
        return u.getFullName() != null && !u.getFullName().isBlank()
                && u.getPhone() != null && u.getPhone().matches("^0\\d{9}$")
                && u.getAddress() != null && !u.getAddress().isBlank();
    }

    public UserResponse updateProfile(User actor, ProfileRequest req) {
        User u = userRepository.findById(actor.getId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Không tìm thấy tài khoản"));
        String phone = blank(req.getPhone());
        // Phụ huynh đăng nhập bằng số điện thoại và trung tâm dùng số này để nhận ra con, nên không tự đổi được
        if (u.getRole() == Role.PARENT && u.getPhone() != null && !u.getPhone().isBlank() && !u.getPhone().equals(phone)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Số điện thoại là tên đăng nhập của bạn. Muốn đổi, bạn liên hệ trung tâm.");
        }
        u.setFullName(req.getFullName().trim());
        u.setPhone(phone);
        u.setEmail(blank(req.getEmail()));
        u.setAddress(blank(req.getAddress()));
        return UserResponse.from(userRepository.save(u));
    }

    private static String blank(String v) {
        return v == null || v.isBlank() ? null : v.trim();
    }
}
