package com.fyfa.academy;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.scheduling.annotation.EnableScheduling;

@SpringBootApplication
@EnableScheduling
public class FyfaAcademyApplication {
    public static void main(String[] args) {
        SpringApplication.run(FyfaAcademyApplication.class, args);
    }
}
