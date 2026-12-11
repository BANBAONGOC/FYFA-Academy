package com.fyfa.academy.repository;

import com.fyfa.academy.model.Student;
import org.springframework.data.mongodb.repository.MongoRepository;

import java.util.List;

public interface StudentRepository extends MongoRepository<Student, String> {

    List<Student> findAllByOrderByCreatedAtDesc();

    List<Student> findByParentPhone(String parentPhone);

    long countByStatus(String status);
}
