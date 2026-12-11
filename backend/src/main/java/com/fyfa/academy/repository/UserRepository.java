package com.fyfa.academy.repository;

import com.fyfa.academy.model.Role;
import com.fyfa.academy.model.User;
import org.springframework.data.mongodb.repository.MongoRepository;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

public interface UserRepository extends MongoRepository<User, String> {

    Optional<User> findByUsername(String username);

    boolean existsByUsername(String username);

    long countByPendingApprovalTrue();

    List<User> findByRoleIn(Collection<Role> roles);

    List<User> findByRoleInAndActiveTrue(Collection<Role> roles);
}
