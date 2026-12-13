package com.interviewiq.backend.controller;

import com.interviewiq.backend.entity.Resume;
import com.interviewiq.backend.service.ResumeService;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

@RestController
@RequestMapping("/api/resumes")
public class ResumeController {

    private final ResumeService resumeService;

    public ResumeController(ResumeService resumeService) {
        this.resumeService = resumeService;
    }

    @PostMapping("/upload")
    public ResponseEntity<Resume> uploadResume(
            @RequestParam("file") MultipartFile file,
            Authentication authentication) {

        try {
            String email = authentication.getName();

            Resume resume = resumeService.saveResume(file, email);

            return ResponseEntity.ok(resume);

        } catch (Exception e) {
            return ResponseEntity.internalServerError().build();
        }
    }
}