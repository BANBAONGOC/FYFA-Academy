package com.fyfa.academy.repository;

import com.fyfa.academy.model.ShopSettings;
import org.springframework.data.mongodb.repository.MongoRepository;

public interface ShopSettingsRepository extends MongoRepository<ShopSettings, String> {
}
