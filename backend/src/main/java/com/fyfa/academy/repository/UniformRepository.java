package com.fyfa.academy.repository;

import com.fyfa.academy.model.Uniform;
import org.springframework.data.mongodb.repository.MongoRepository;

import java.util.List;

public interface UniformRepository extends MongoRepository<Uniform, String> {

    List<Uniform> findByType(String type);
}
