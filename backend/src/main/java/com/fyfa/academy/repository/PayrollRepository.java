package com.fyfa.academy.repository;

import com.fyfa.academy.model.Payroll;
import org.springframework.data.mongodb.repository.MongoRepository;

import java.util.List;

public interface PayrollRepository extends MongoRepository<Payroll, String> {

    List<Payroll> findByMonthOrderByPositionDescStaffNameAsc(String month);

    boolean existsByStaffIdAndMonth(String staffId, String month);
}
