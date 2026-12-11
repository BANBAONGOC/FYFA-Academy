package com.fyfa.academy.repository;

import com.fyfa.academy.model.ShopOrder;
import org.springframework.data.domain.Sort;
import org.springframework.data.mongodb.repository.MongoRepository;

import java.time.Instant;
import java.util.List;
import java.util.Optional;

public interface ShopOrderRepository extends MongoRepository<ShopOrder, String> {

    Optional<ShopOrder> findByCode(String code);

    boolean existsByCode(String code);

    List<ShopOrder> findByCreatedAtGreaterThanEqualAndCreatedAtLessThan(Instant from, Instant to, Sort sort);

    long countByStatus(String status);

    long countByUserIdAndCreatedAtAfter(String userId, Instant after);

    List<ShopOrder> findByUserId(String userId, Sort sort);
}
