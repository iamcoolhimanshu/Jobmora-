package com.jobapp;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.boot.autoconfigure.security.servlet.UserDetailsServiceAutoConfiguration;

/**
 * Main entry point for the Jobmora Spring Boot backend application.
 */
@SpringBootApplication(exclude = {UserDetailsServiceAutoConfiguration.class})
public class JobmoraApplication {

    // Starts the embedded Tomcat server and initializes the Spring context.
    public static void main(String[] args) {
        SpringApplication.run(JobmoraApplication.class, args);
    }
}
