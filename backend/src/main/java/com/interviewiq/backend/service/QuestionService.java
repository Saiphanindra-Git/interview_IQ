package com.interviewiq.backend.service;

import com.interviewiq.backend.entity.Interview;
import com.interviewiq.backend.entity.Question;
import com.interviewiq.backend.entity.Resume;
import com.interviewiq.backend.entity.User;
import com.interviewiq.backend.repository.InterviewRepository;
import com.interviewiq.backend.repository.QuestionRepository;
import com.interviewiq.backend.repository.ResumeRepository;
import com.interviewiq.backend.repository.UserRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.Optional;

@Service
public class QuestionService {

    private final QuestionRepository questionRepository;
    private final InterviewRepository interviewRepository;
    private final ResumeRepository resumeRepository;
    private final UserRepository userRepository;
    private final GeminiService geminiService;

    public QuestionService(
            QuestionRepository questionRepository,
            InterviewRepository interviewRepository,
            ResumeRepository resumeRepository,
            UserRepository userRepository,
            GeminiService geminiService) {
        this.questionRepository = questionRepository;
        this.interviewRepository = interviewRepository;
        this.resumeRepository = resumeRepository;
        this.userRepository = userRepository;
        this.geminiService = geminiService;
    }

    public Question addQuestion(
            Long interviewId,
            String questionText,
            String category,
            String difficulty,
            int questionOrder) {

        Interview interview = interviewRepository.findById(interviewId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Interview not found with id: " + interviewId));

        Question question = new Question();
        question.setQuestionText(questionText);
        question.setCategory(category);
        question.setDifficulty(difficulty);
        question.setQuestionOrder(questionOrder);
        question.setInterview(interview);
        return questionRepository.save(question);
    }

    /**
     * Automatically generates tailored interview questions using Gemini AI
     * based on the candidate's extracted resume text, job role, and difficulty.
     * Guaranteed to generate a fresh set and isolate questions per interview.
     */
    public List<Question> generateQuestionsForInterview(Long interviewId, Long resumeId, int count, String userEmail, String customJobRole) {
        Interview interview = interviewRepository.findById(interviewId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Interview not found with id: " + interviewId));

        // 1. Resolve User
        User user = null;
        if (userEmail != null && !userEmail.isBlank()) {
            user = userRepository.findByEmail(userEmail).orElse(null);
        }
        if (user == null && interview.getUser() != null) {
            user = interview.getUser();
        }

        // 2. Resolve Candidate's Resume
        String resumeText = "";
        if (resumeId != null) {
            Resume resume = resumeRepository.findById(resumeId)
                    .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Resume not found with id: " + resumeId));
            resumeText = resume.getExtractedText() != null ? resume.getExtractedText() : "";
        } else if (user != null) {
            List<Resume> userResumes = resumeRepository.findByUserIdOrderByUploadedAtDesc(user.getId());
            if (!userResumes.isEmpty()) {
                resumeText = userResumes.get(0).getExtractedText() != null ? userResumes.get(0).getExtractedText() : "";
            }
        }

        if (resumeText.isBlank()) {
            // Fallback to most recent uploaded resume if available
            resumeText = resumeRepository.findTopByOrderByUploadedAtDesc()
                    .map(Resume::getExtractedText)
                    .orElse("");
        }

        // 3. Resolve Target Job Role
        String effectiveJobRole = "Software Developer";
        if (customJobRole != null && !customJobRole.isBlank()) {
            effectiveJobRole = customJobRole.trim();
        } else if (interview.getJobRole() != null && !interview.getJobRole().isBlank()) {
            effectiveJobRole = interview.getJobRole().trim();
        }

        String roundType = interview.getType() != null ? interview.getType().trim().toUpperCase() : "TECHNICAL";
        boolean isCodingRound = roundType.contains("COD") || roundType.contains("LEET") || roundType.contains("DSA") || roundType.contains("PROGRAM");
        if (isCodingRound) {
            roundType = "CODING";
        }

        // 4. Retrieve Previous Question Texts as Negative Context (to prevent duplicate questions)
        List<String> previousQuestions = questionRepository.findAll().stream()
                .map(Question::getQuestionText)
                .filter(q -> q != null && !q.isBlank())
                .distinct()
                .limit(40)
                .toList();

        int targetCount = (count > 0 && count <= 15) ? count : 5;

        // 5. Generate Fresh Questions via Gemini
        System.out.println("[QuestionService.generateQuestionsForInterview] Requesting questions for interviewId=" + interviewId + ", roundType='" + roundType + "', isCodingRound=" + isCodingRound);
        List<GeminiService.GeneratedQuestion> generatedList = geminiService.generateQuestions(
                effectiveJobRole,
                roundType,
                interview.getDifficulty(),
                resumeText,
                previousQuestions,
                targetCount
        );

        // 6. Save newly generated questions specifically for this Interview
        List<Question> savedQuestions = new ArrayList<>();
        int order = 1;
        for (GeminiService.GeneratedQuestion gq : generatedList) {
            Question question = new Question();
            question.setQuestionText(gq.getQuestionText());
            question.setCategory(isCodingRound ? "Coding" : (gq.getCategory() != null ? gq.getCategory() : effectiveJobRole));
            question.setDifficulty(gq.getDifficulty() != null ? gq.getDifficulty() : interview.getDifficulty());
            question.setQuestionOrder(order++);
            question.setInterview(interview);
            Question saved = questionRepository.save(question);
            savedQuestions.add(saved);
        }

        System.out.println("[QuestionService.generateQuestionsForInterview] Saved " + savedQuestions.size() + " fresh questions to DB for interviewId=" + interviewId);
        return savedQuestions;
    }

    public List<Question> generateQuestionsForInterview(Long interviewId, Long resumeId, int count) {
        return generateQuestionsForInterview(interviewId, resumeId, count, null, null);
    }

    public List<Question> getQuestionsByInterviewId(Long interviewId) {
        List<Question> list = questionRepository.findByInterviewIdOrderByQuestionOrderAsc(interviewId);
        System.out.println("[QuestionService.getQuestionsByInterviewId] Found " + list.size() + " questions in DB for interviewId=" + interviewId);
        return list;
    }
}