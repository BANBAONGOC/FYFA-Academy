package com.fyfa.academy.repository;

import com.fyfa.academy.model.HomePhotoFile;
import org.springframework.data.mongodb.repository.MongoRepository;

public interface HomePhotoFileRepository extends MongoRepository<HomePhotoFile, String> {
}
