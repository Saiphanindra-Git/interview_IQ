package com.interviewiq.backend.dto;

import java.time.LocalDateTime;

import java.util.List;

public class EvaluationResponse {

    private Long answerId;
    private Long questionId;
    private String questionText;
    private String userAnswer;
    private Double score;
    private String feedback;
    private String correctness;
    private List<String> missingPoints;
    private LocalDateTime evaluatedAt;

    public EvaluationResponse() {
    }

    public EvaluationResponse(Long answerId, Long questionId, String questionText, String userAnswer, Double score, String feedback, LocalDateTime evaluatedAt) {
        this.answerId = answerId;
        this.questionId = questionId;
        this.questionText = questionText;
        this.userAnswer = userAnswer;
        this.score = score;
        this.feedback = feedback;
        this.evaluatedAt = evaluatedAt;
    }

    public EvaluationResponse(Long answerId, Long questionId, String questionText, String userAnswer, Double score, String feedback, String correctness, List<String> missingPoints, LocalDateTime evaluatedAt) {
        this.answerId = answerId;
        this.questionId = questionId;
        this.questionText = questionText;
        this.userAnswer = userAnswer;
        this.score = score;
        this.feedback = feedback;
        this.correctness = correctness;
        this.missingPoints = missingPoints;
        this.evaluatedAt = evaluatedAt;
    }

    public Long getAnswerId() {
        return answerId;
    }

    public void setAnswerId(Long answerId) {
        this.answerId = answerId;
    }

    public Long getQuestionId() {
        return questionId;
    }

    public void setQuestionId(Long questionId) {
        this.questionId = questionId;
    }

    public String getQuestionText() {
        return questionText;
    }

    public void setQuestionText(String questionText) {
        this.questionText = questionText;
    }

    public String getUserAnswer() {
        return userAnswer;
    }

    public void setUserAnswer(String userAnswer) {
        this.userAnswer = userAnswer;
    }

    public Double getScore() {
        return score;
    }

    public void setScore(Double score) {
        this.score = score;
    }

    public String getFeedback() {
        return feedback;
    }

    public void setFeedback(String feedback) {
        this.feedback = feedback;
    }

    public String getCorrectness() {
        return correctness;
    }

    public void setCorrectness(String correctness) {
        this.correctness = correctness;
    }

    public List<String> getMissingPoints() {
        return missingPoints;
    }

    public void setMissingPoints(List<String> missingPoints) {
        this.missingPoints = missingPoints;
    }

    public LocalDateTime getEvaluatedAt() {
        return evaluatedAt;
    }

    public void setEvaluatedAt(LocalDateTime evaluatedAt) {
        this.evaluatedAt = evaluatedAt;
    }
}
