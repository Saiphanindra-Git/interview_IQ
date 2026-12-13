package com.interviewiq.backend.service;

import com.interviewiq.backend.entity.Resume;
import com.interviewiq.backend.entity.User;
import com.interviewiq.backend.repository.ResumeRepository;
import com.interviewiq.backend.repository.UserRepository;
import org.apache.pdfbox.Loader;
import org.apache.pdfbox.pdmodel.PDDocument;
import org.apache.pdfbox.text.PDFTextStripper;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.nio.file.StandardCopyOption;
import java.time.LocalDateTime;

@Service
public class ResumeService {

    private final ResumeRepository resumeRepository;
    private final UserRepository userRepository;

    public ResumeService(
            ResumeRepository resumeRepository,
            UserRepository userRepository) {
        this.resumeRepository = resumeRepository;
        this.userRepository = userRepository;
    }

    public Resume saveResume(MultipartFile file) throws IOException {
        return saveResume(file, null);
    }

    public Resume saveResume(MultipartFile file, String email) throws IOException {
        Path uploadDirectory = Paths.get("uploads/resumes");
        Files.createDirectories(uploadDirectory);

        String originalName = file.getOriginalFilename();
        String safeName = (originalName != null && !originalName.isBlank())
                ? System.currentTimeMillis() + "_" + originalName.replaceAll("[^a-zA-Z0-9._-]", "_")
                : "resume_" + System.currentTimeMillis() + ".pdf";

        Path filePath = uploadDirectory.resolve(safeName);
        Files.copy(file.getInputStream(), filePath, StandardCopyOption.REPLACE_EXISTING);

        String extractedText = "";
        String lowerName = (originalName != null) ? originalName.toLowerCase() : "";

        if (lowerName.endsWith(".txt") || lowerName.endsWith(".md")) {
            try {
                extractedText = new String(file.getBytes(), java.nio.charset.StandardCharsets.UTF_8);
            } catch (Exception ignored) {
                extractedText = "";
            }
        } else {
            // Attempt PDFBox extraction
            try (PDDocument document = Loader.loadPDF(filePath.toFile())) {
                PDFTextStripper pdfTextStripper = new PDFTextStripper();
                extractedText = pdfTextStripper.getText(document);
            } catch (Exception e) {
                System.err.println("[ResumeService] Note: Could not parse as strict PDF (" + e.getMessage() + "). Using filename context.");
                extractedText = "Resume file: " + (originalName != null ? originalName : "Candidate Resume");
            }
        }

        if (extractedText == null || extractedText.isBlank()) {
            extractedText = "Candidate Resume: " + (originalName != null ? originalName : "Software Developer Profile");
        }

        Resume resume = new Resume();
        resume.setFileName(originalName != null ? originalName : safeName);
        resume.setFilePath(filePath.toString());
        resume.setExtractedText(extractedText);
        resume.setUploadedAt(LocalDateTime.now());

        if (email != null && !email.isBlank()) {
            User user = userRepository.findByEmail(email).orElse(null);
            resume.setUser(user);
        }

        return resumeRepository.save(resume);
    }
}