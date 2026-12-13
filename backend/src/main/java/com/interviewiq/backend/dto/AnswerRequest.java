package com.interviewiq.backend.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

public class AnswerRequest {

    @NotNull(message = "Interview ID is required")
    private Long interviewId;

    @NotNull(message = "Question ID is required")
    private Long questionId;

    private String userAnswer;

    private String approach;

    public AnswerRequest() {
    }

    public AnswerRequest(Long interviewId, Long questionId, String userAnswer) {
        this.interviewId = interviewId;
        this.questionId = questionId;
        this.userAnswer = userAnswer;
    }

    public AnswerRequest(Long interviewId, Long questionId, String userAnswer, String approach) {
        this.interviewId = interviewId;
        this.questionId = questionId;
        this.userAnswer = userAnswer;
        this.approach = approach;
    }

    public Long getInterviewId() {
        return interviewId;
    }

    public void setInterviewId(Long interviewId) {
        this.interviewId = interviewId;
    }

    public Long getQuestionId() {
        return questionId;
    }

    public void setQuestionId(Long questionId) {
        this.questionId = questionId;
    }

    public String getUserAnswer() {
        return userAnswer;
    }

    public void setUserAnswer(String userAnswer) {
        this.userAnswer = userAnswer;
    }

    public String getApproach() {
        return approach;
    }

    public void setApproach(String approach) {
        this.approach = approach;
    }
}
