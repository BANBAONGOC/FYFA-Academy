package com.fyfa.academy.repository;

import com.fyfa.academy.model.FeePolicyHistory;
import org.springframework.data.mongodb.repository.MongoRepository;

import java.util.List;

public interface FeePolicyHistoryRepository extends MongoRepository<FeePolicyHistory, String> {

    List<FeePolicyHistory> findTop50ByFacilityNameOrderByChangedAtDesc(String facilityName);

    List<FeePolicyHistory> findByFacilityName(String facilityName);
}
