package com.fyfa.academy.config;

import com.fyfa.academy.model.Role;
import com.fyfa.academy.model.User;
import com.fyfa.academy.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

import java.util.List;
import java.util.UUID;

/**
 * Tạo tài khoản Admin đầu tiên (tên đăng nhập: admin) khi hệ thống chưa có Admin nào.
 * Mật khẩu lấy từ ADMIN_PASSWORD trong backend/.env; không có thì tự sinh và in ra cửa sổ chạy backend.
 */
@Slf4j
@Component
@RequiredArgsConstructor
public class DataInitializer implements CommandLineRunner {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;

    @Value("${fyfa.admin-password:}")
    private String adminPassword;

    @Override
    public void run(String... args) {
        if (!userRepository.findByRoleIn(List.of(Role.ADMIN)).isEmpty() || userRepository.existsByUsername("admin")) return;
        boolean generated = adminPassword == null || adminPassword.isBlank();
        String password = generated ? UUID.randomUUID().toString().substring(0, 13) : adminPassword.trim();
        userRepository.save(User.builder()
                .username("admin")
                .password(passwordEncoder.encode(password))
                .fullName("Quản trị viên FYFA")
                .role(Role.ADMIN)
                .active(true)
                .build());
        log.info("Đã tạo tài khoản Admin: admin / {}", generated ? password : "(mật khẩu trong backend/.env)");
    }
}
