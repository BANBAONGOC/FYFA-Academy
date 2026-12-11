package com.fyfa.academy.repository;

import com.fyfa.academy.model.HomeContent;
import org.springframework.data.mongodb.repository.MongoRepository;

public interface HomeContentRepository extends MongoRepository<HomeContent, String> {
}
