package com.fyfa.academy.repository;

import com.fyfa.academy.model.HomeEvent;
import org.springframework.data.mongodb.repository.MongoRepository;

public interface HomeEventRepository extends MongoRepository<HomeEvent, String> {
}
