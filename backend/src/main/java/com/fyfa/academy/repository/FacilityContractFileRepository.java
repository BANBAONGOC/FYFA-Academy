package com.fyfa.academy.repository;

import com.fyfa.academy.model.FacilityContractFile;
import org.springframework.data.mongodb.repository.MongoRepository;

public interface FacilityContractFileRepository extends MongoRepository<FacilityContractFile, String> {

    void deleteByFacilityId(String facilityId);
}
