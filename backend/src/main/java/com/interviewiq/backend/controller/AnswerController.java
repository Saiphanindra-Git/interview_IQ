package com.interviewiq.backend.controller;

import com.interviewiq.backend.dto.AnswerRequest;
import com.interviewiq.backend.dto.EvaluationResponse;
import com.interviewiq.backend.service.AnswerService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import java.security.Principal;

@RestController
@RequestMapping("/api/answers")
public class AnswerController {

    private final AnswerService answerService;

    public AnswerController(AnswerService answerService) {
        this.answerService = answerService;
    }

    /**
     * POST /api/answers
     * Submits an answer for a specific question in an interview.
     * Evaluates the answer and returns the score + feedback.
     */
    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public EvaluationResponse submitAnswer(
            @Valid @RequestBody AnswerRequest request,
            Principal principal) {
        String email = principal != null ? principal.getName() : null;
        return answerService.submitAnswer(request, email);
    }

    /**
     * POST /api/answers/evaluate/{answerId}
     * Evaluates (or re-evaluates) an answer by answerId.
     */
    @PostMapping("/evaluate/{answerId}")
    public EvaluationResponse evaluateAnswer(@PathVariable Long answerId) {
        return answerService.evaluateAnswer(answerId);
    }
}
