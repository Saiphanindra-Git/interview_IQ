package com.interviewiq.backend.controller;

import com.interviewiq.backend.entity.Question;
import com.interviewiq.backend.service.QuestionService;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import java.security.Principal;
import java.util.List;

@RestController
@RequestMapping("/api/questions")
public class QuestionController {

    private final QuestionService questionService;

    public QuestionController(QuestionService questionService) {
        this.questionService = questionService;
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public Question addQuestion(
            @RequestParam Long interviewId,
            @RequestParam String questionText,
            @RequestParam String category,
            @RequestParam String difficulty,
            @RequestParam int questionOrder) {

        return questionService.addQuestion(
                interviewId,
                questionText,
                category,
                difficulty,
                questionOrder
        );
    }

    /**
     * POST /api/questions/generate
     * Automatically generates tailored interview questions using Gemini AI from resume text and job role.
     */
    @PostMapping("/generate")
    @ResponseStatus(HttpStatus.CREATED)
    public List<Question> generateQuestions(
            @RequestParam Long interviewId,
            @RequestParam(required = false) Long resumeId,
            @RequestParam(defaultValue = "5") int count,
            @RequestParam(required = false) String jobRole,
            Principal principal) {
        String email = principal != null ? principal.getName() : null;
        return questionService.generateQuestionsForInterview(interviewId, resumeId, count, email, jobRole);
    }

    /**
     * POST /api/questions/generate/{interviewId}
     * Path-variable endpoint for generating questions for an interview.
     */
    @PostMapping("/generate/{interviewId}")
    @ResponseStatus(HttpStatus.CREATED)
    public List<Question> generateQuestionsByPath(
            @PathVariable Long interviewId,
            @RequestParam(required = false) Long resumeId,
            @RequestParam(defaultValue = "5") int count,
            @RequestParam(required = false) String jobRole,
            Principal principal) {
        String email = principal != null ? principal.getName() : null;
        return questionService.generateQuestionsForInterview(interviewId, resumeId, count, email, jobRole);
    }

    /**
     * GET /api/questions/interview/{interviewId}
     * Retrieves all questions associated with a specific interview session.
     */
    @GetMapping("/interview/{interviewId}")
    public List<Question> getQuestionsByInterview(@PathVariable Long interviewId) {
        return questionService.getQuestionsByInterviewId(interviewId);
    }
}