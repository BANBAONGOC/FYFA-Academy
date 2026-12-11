package com.fyfa.academy.repository;

import com.fyfa.academy.model.CenterSettings;
import org.springframework.data.mongodb.repository.MongoRepository;

public interface CenterSettingsRepository extends MongoRepository<CenterSettings, String> {
}
