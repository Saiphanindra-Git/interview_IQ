package com.interviewiq.backend.controller;

import com.interviewiq.backend.entity.User;
import com.interviewiq.backend.repository.UserRepository;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.web.servlet.MockMvc;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.httpBasic;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
class AuthControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private PasswordEncoder passwordEncoder;

    @BeforeEach
    @AfterEach
    void cleanup() {
        userRepository.findByEmail("auth.test@example.com").ifPresent(userRepository::delete);
    }

    @Test
    void registerSucceeds_andReturns201_withoutPasswordField() throws Exception {
        String json = """
                {
                    "name": "Test User",
                    "email": "auth.test@example.com",
                    "password": "password123"
                }
                """;

        mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.id").isNumber())
                .andExpect(jsonPath("$.name").value("Test User"))
                .andExpect(jsonPath("$.email").value("auth.test@example.com"))
                .andExpect(jsonPath("$.password").doesNotExist());

        // Verify user is in database with BCrypt hash
        User saved = userRepository.findByEmail("auth.test@example.com").orElseThrow();
        assertThat(saved.getPassword()).isNotEqualTo("password123");
        assertThat(passwordEncoder.matches("password123", saved.getPassword())).isTrue();
    }

    @Test
    void register_duplicateEmail_returns409() throws Exception {
        String json = """
                {
                    "name": "Test User",
                    "email": "auth.test@example.com",
                    "password": "password123"
                }
                """;

        mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json))
                .andExpect(status().isCreated());

        mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json))
                .andExpect(status().isConflict());
    }

    @Test
    void register_missingFields_returns400() throws Exception {
        String json = "{}";

        mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json))
                .andExpect(status().isBadRequest());
    }

    @Test
    void register_shortPassword_returns400() throws Exception {
        String json = """
                {
                    "name": "Test User",
                    "email": "auth.test@example.com",
                    "password": "abc"
                }
                """;

        mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json))
                .andExpect(status().isBadRequest());
    }

    @Test
    void basicAuth_withValidCredentials_returns200() throws Exception {
        // Register user first
        String json = """
                {
                    "name": "Auth User",
                    "email": "auth.test@example.com",
                    "password": "secretPassword123"
                }
                """;

        mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json))
                .andExpect(status().isCreated());

        // Access protected endpoint with valid HTTP Basic credentials
        mockMvc.perform(get("/api/auth/me")
                        .with(httpBasic("auth.test@example.com", "secretPassword123")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.email").value("auth.test@example.com"))
                .andExpect(jsonPath("$.name").value("Auth User"))
                .andExpect(jsonPath("$.password").doesNotExist());
    }

    @Test
    void basicAuth_withInvalidCredentials_returns401() throws Exception {
        mockMvc.perform(get("/api/auth/me")
                        .with(httpBasic("wrong@example.com", "badPassword")))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void protectedEndpoint_withoutCredentials_returns401() throws Exception {
        mockMvc.perform(get("/api/auth/me"))
                .andExpect(status().isUnauthorized());

        mockMvc.perform(get("/api/test"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void publicEndpoint_health_accessibleWithoutAuth() throws Exception {
        mockMvc.perform(get("/api/health"))
                .andExpect(status().isOk())
                .andExpect(content().string("InterviewIQ Backend is healthy"));
    }
}
