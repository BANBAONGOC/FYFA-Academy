package com.fyfa.academy.repository;

import com.fyfa.academy.model.WorkShift;
import org.springframework.data.mongodb.repository.MongoRepository;

public interface WorkShiftRepository extends MongoRepository<WorkShift, String> {

    long countByDayOfWeekNotNull();
}
