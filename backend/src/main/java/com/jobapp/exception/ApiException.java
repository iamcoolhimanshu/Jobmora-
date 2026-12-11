package com.jobapp.exception;

import lombok.Getter;
import org.springframework.http.HttpStatus;

/**
 * Custom runtime exception carrying an HTTP status code and user-friendly message.
 */
@Getter
public class ApiException extends RuntimeException {

    private final HttpStatus status;

    // Creates an API exception with the given HTTP status and error message.
    public ApiException(HttpStatus status, String message) {
        super(message);
        this.status = status;
    }
}
