package com.fyfa.academy.repository;

import com.fyfa.academy.model.StudentPhoto;
import org.springframework.data.mongodb.repository.MongoRepository;

public interface StudentPhotoRepository extends MongoRepository<StudentPhoto, String> {
}
