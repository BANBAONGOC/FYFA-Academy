package com.fyfa.academy.dto.response;

import com.fyfa.academy.model.Role;
import com.fyfa.academy.model.User;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.Instant;

/** Thông tin tài khoản trả về frontend (không bao gồm mật khẩu). */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class UserResponse {

    private String id;
    private String username;
    private String fullName;
    private String phone;
    private Role role;
    private String roleLabel;
    private boolean active;
    private boolean pendingApproval;
    private String childName;
    private String childFacility;
    private String email;
    private String address;
    private java.util.List<String> facilities;
    private Instant createdAt;

    public static UserResponse from(User u) {
        return UserResponse.builder()
                .id(u.getId())
                .username(u.getUsername())
                .fullName(u.getFullName())
                .phone(u.getPhone())
                .role(u.getRole())
                .roleLabel(u.getRole() == null ? null : u.getRole().getLabel())
                .active(u.isActive())
                .pendingApproval(Boolean.TRUE.equals(u.getPendingApproval()))
                .childName(u.getChildName())
                .childFacility(u.getChildFacility())
                .email(u.getEmail())
                .address(u.getAddress())
                .facilities(u.getFacilities() == null ? java.util.List.of() : u.getFacilities())
                .createdAt(u.getCreatedAt())
                .build();
    }
}
