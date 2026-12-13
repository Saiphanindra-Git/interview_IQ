package com.interviewiq.backend.controller;

import com.interviewiq.backend.dto.InterviewReportResponse;
import com.interviewiq.backend.dto.InterviewScoreResponse;
import com.interviewiq.backend.entity.Interview;
import com.interviewiq.backend.service.InterviewService;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import java.security.Principal;
import java.util.List;

@RestController
@RequestMapping("/api/interviews")
public class InterviewController {

    private final InterviewService interviewService;

    public InterviewController(InterviewService interviewService) {
        this.interviewService = interviewService;
    }

    /**
     * POST /api/interviews
     * Starts a new interview session.
     */
    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public Interview startInterview(
            @RequestParam String type,
            @RequestParam String difficulty,
            @RequestParam(required = false) String jobRole,
            Principal principal) {
        String email = principal != null ? principal.getName() : null;
        return interviewService.startInterview(type, difficulty, jobRole, email);
    }

    /**
     * GET /api/interviews
     * Retrieves the 5 most recent interviews for the authenticated user.
     */
    @GetMapping
    public List<Interview> getAllInterviews(Principal principal) {
        String email = principal != null ? principal.getName() : null;
        return interviewService.getAllInterviews(email);
    }

    /**
     * GET /api/interviews/{interviewId}/score
     * Retrieves the aggregate score for an interview.
     */
    @GetMapping("/{interviewId}/score")
    public InterviewScoreResponse getInterviewScore(@PathVariable Long interviewId) {
        return interviewService.getInterviewScore(interviewId);
    }

    /**
     * GET /api/interviews/{interviewId}/report
     * Generates a full report including questions, candidate answers, scores, and feedback.
     */
    @GetMapping("/{interviewId}/report")
    public InterviewReportResponse getInterviewReport(@PathVariable Long interviewId) {
        return interviewService.getInterviewReport(interviewId);
    }
}