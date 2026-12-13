package com.interviewiq.backend.controller;

import com.interviewiq.backend.dto.RegisterRequest;
import com.interviewiq.backend.dto.RegisterResponse;
import com.interviewiq.backend.service.UserService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private final UserService userService;

    public AuthController(UserService userService) {
        this.userService = userService;
    }

    /**
     * POST /api/auth/register
     *
     * Accepts name, email, and password in the request body.
     * Returns the created user (without the password hash).
     * Returns 409 if the email is already registered.
     * Returns 400 if validation fails.
     */
    @PostMapping("/register")
    @ResponseStatus(HttpStatus.CREATED)
    public RegisterResponse register(@Valid @RequestBody RegisterRequest request) {
        return userService.register(request);
    }

    /**
     * GET /api/auth/me and GET /api/auth/login
     *
     * Protected endpoint using Spring Security HTTP Basic Auth.
     * When valid Basic Auth credentials (email and password) are supplied,
     * returns the authenticated user's profile (never returning the password).
     */
    @org.springframework.web.bind.annotation.GetMapping({"/me", "/login"})
    public RegisterResponse getAuthenticatedUser(java.security.Principal principal) {
        return userService.getCurrentUser(principal.getName());
    }
}
