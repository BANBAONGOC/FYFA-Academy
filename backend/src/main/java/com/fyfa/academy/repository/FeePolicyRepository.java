package com.fyfa.academy.repository;

import com.fyfa.academy.model.FeePolicy;
import org.springframework.data.mongodb.repository.MongoRepository;

import java.util.Optional;

public interface FeePolicyRepository extends MongoRepository<FeePolicy, String> {

    Optional<FeePolicy> findByFacilityName(String facilityName);
}
