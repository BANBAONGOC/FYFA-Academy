package com.fyfa.academy.repository;

import com.fyfa.academy.model.PaymentProofFile;
import org.springframework.data.mongodb.repository.MongoRepository;

public interface PaymentProofFileRepository extends MongoRepository<PaymentProofFile, String> {

    void deleteByPaymentId(String paymentId);
}
