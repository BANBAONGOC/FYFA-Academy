package com.fyfa.academy.repository;

import com.fyfa.academy.model.HomeImage;
import org.springframework.data.mongodb.repository.MongoRepository;

public interface HomeImageRepository extends MongoRepository<HomeImage, String> {
}
