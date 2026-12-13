package com.interviewiq.backend.controller;

import com.interviewiq.backend.entity.Resume;
import com.interviewiq.backend.service.ResumeService;
import org.springframework.http.ResponseEntity;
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
    public ResponseEntity<?> uploadResume(
            @RequestParam("file") MultipartFile file,
            java.security.Principal principal) {

        try {
            if (file == null || file.isEmpty()) {
                return ResponseEntity.badRequest().body(java.util.Map.of("message", "Uploaded file is empty. Please select a valid resume file."));
            }
            String email = principal != null ? principal.getName() : null;
            Resume resume = resumeService.saveResume(file, email);
            return ResponseEntity.ok(resume);

        } catch (Exception e) {
            e.printStackTrace();
            return ResponseEntity.status(org.springframework.http.HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(java.util.Map.of("message", "Error uploading resume: " + e.getMessage()));
        }
    }
}