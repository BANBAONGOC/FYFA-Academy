package com.fyfa.academy.repository;

import com.fyfa.academy.model.UniformHandover;
import org.springframework.data.mongodb.repository.MongoRepository;

public interface UniformHandoverRepository extends MongoRepository<UniformHandover, String> {

    boolean existsByUniformId(String uniformId);
}
