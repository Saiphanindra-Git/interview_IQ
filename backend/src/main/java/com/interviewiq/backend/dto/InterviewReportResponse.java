package com.interviewiq.backend.dto;

import java.time.LocalDateTime;
import java.util.List;

public class InterviewReportResponse {

    private Long interviewId;
    private String type;
    private String difficulty;
    private String status;
    private LocalDateTime startedAt;
    private LocalDateTime completedAt;
    private int totalQuestions;
    private int answeredQuestions;
    private Double overallScore;
    private String overallFeedback;
    private List<EvaluationResponse> questionEvaluations;

    public InterviewReportResponse() {
    }

    public InterviewReportResponse(Long interviewId, String type, String difficulty, String status, LocalDateTime startedAt, LocalDateTime completedAt, int totalQuestions, int answeredQuestions, Double overallScore, String overallFeedback, List<EvaluationResponse> questionEvaluations) {
        this.interviewId = interviewId;
        this.type = type;
        this.difficulty = difficulty;
        this.status = status;
        this.startedAt = startedAt;
        this.completedAt = completedAt;
        this.totalQuestions = totalQuestions;
        this.answeredQuestions = answeredQuestions;
        this.overallScore = overallScore;
        this.overallFeedback = overallFeedback;
        this.questionEvaluations = questionEvaluations;
    }

    public Long getInterviewId() {
        return interviewId;
    }

    public void setInterviewId(Long interviewId) {
        this.interviewId = interviewId;
    }

    public String getType() {
        return type;
    }

    public void setType(String type) {
        this.type = type;
    }

    public String getDifficulty() {
        return difficulty;
    }

    public void setDifficulty(String difficulty) {
        this.difficulty = difficulty;
    }

    public String getStatus() {
        return status;
    }

    public void setStatus(String status) {
        this.status = status;
    }

    public LocalDateTime getStartedAt() {
        return startedAt;
    }

    public void setStartedAt(LocalDateTime startedAt) {
        this.startedAt = startedAt;
    }

    public LocalDateTime getCompletedAt() {
        return completedAt;
    }

    public void setCompletedAt(LocalDateTime completedAt) {
        this.completedAt = completedAt;
    }

    public int getTotalQuestions() {
        return totalQuestions;
    }

    public void setTotalQuestions(int totalQuestions) {
        this.totalQuestions = totalQuestions;
    }

    public int getAnsweredQuestions() {
        return answeredQuestions;
    }

    public void setAnsweredQuestions(int answeredQuestions) {
        this.answeredQuestions = answeredQuestions;
    }

    public Double getOverallScore() {
        return overallScore;
    }

    public void setOverallScore(Double overallScore) {
        this.overallScore = overallScore;
    }

    public String getOverallFeedback() {
        return overallFeedback;
    }

    public void setOverallFeedback(String overallFeedback) {
        this.overallFeedback = overallFeedback;
    }

    public List<EvaluationResponse> getQuestionEvaluations() {
        return questionEvaluations;
    }

    public void setQuestionEvaluations(List<EvaluationResponse> questionEvaluations) {
        this.questionEvaluations = questionEvaluations;
    }
}
