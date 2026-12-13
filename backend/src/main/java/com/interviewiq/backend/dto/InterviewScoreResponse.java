package com.interviewiq.backend.dto;

public class InterviewScoreResponse {

    private Long interviewId;
    private int totalQuestions;
    private int answeredQuestions;
    private Double averageScore;
    private String status;

    public InterviewScoreResponse() {
    }

    public InterviewScoreResponse(Long interviewId, int totalQuestions, int answeredQuestions, Double averageScore, String status) {
        this.interviewId = interviewId;
        this.totalQuestions = totalQuestions;
        this.answeredQuestions = answeredQuestions;
        this.averageScore = averageScore;
        this.status = status;
    }

    public Long getInterviewId() {
        return interviewId;
    }

    public void setInterviewId(Long interviewId) {
        this.interviewId = interviewId;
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

    public Double getAverageScore() {
        return averageScore;
    }

    public void setAverageScore(Double averageScore) {
        this.averageScore = averageScore;
    }

    public String getStatus() {
        return status;
    }

    public void setStatus(String status) {
        this.status = status;
    }
}
