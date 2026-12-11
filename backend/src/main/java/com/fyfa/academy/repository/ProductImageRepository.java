package com.fyfa.academy.repository;

import com.fyfa.academy.model.ProductImage;
import org.springframework.data.mongodb.repository.MongoRepository;

public interface ProductImageRepository extends MongoRepository<ProductImage, String> {
}
