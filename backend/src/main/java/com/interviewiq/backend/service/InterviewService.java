package com.interviewiq.backend.service;

import com.interviewiq.backend.dto.EvaluationResponse;
import com.interviewiq.backend.dto.InterviewReportResponse;
import com.interviewiq.backend.dto.InterviewScoreResponse;
import com.interviewiq.backend.entity.Answer;
import com.interviewiq.backend.entity.Interview;
import com.interviewiq.backend.entity.Question;
import com.interviewiq.backend.entity.User;
import com.interviewiq.backend.repository.AnswerRepository;
import com.interviewiq.backend.repository.InterviewRepository;
import com.interviewiq.backend.repository.QuestionRepository;
import com.interviewiq.backend.repository.UserRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@Service
public class InterviewService {

    private final InterviewRepository interviewRepository;
    private final QuestionRepository questionRepository;
    private final AnswerRepository answerRepository;
    private final UserRepository userRepository;

    public InterviewService(
            InterviewRepository interviewRepository,
            QuestionRepository questionRepository,
            AnswerRepository answerRepository,
            UserRepository userRepository) {
        this.interviewRepository = interviewRepository;
        this.questionRepository = questionRepository;
        this.answerRepository = answerRepository;
        this.userRepository = userRepository;
    }

    public List<Interview> getAllInterviews() {
        return getAllInterviews(null);
    }

    public List<Interview> getAllInterviews(String userEmail) {
        if (userEmail != null && !userEmail.isBlank()) {
            User user = userRepository.findByEmail(userEmail).orElse(null);
            if (user != null) {
                return interviewRepository.findTop5ByUserIdOrderByStartedAtDesc(user.getId());
            }
        }
        return interviewRepository.findTop5ByOrderByStartedAtDesc();
    }

    public Interview startInterview(String type, String difficulty, String jobRole, String userEmail) {
        Interview interview = new Interview();
        interview.setType(type);
        interview.setDifficulty(difficulty);
        interview.setJobRole(jobRole);
        interview.setStatus("IN_PROGRESS");
        interview.setStartedAt(LocalDateTime.now());

        if (userEmail != null && !userEmail.isBlank()) {
            User user = userRepository.findByEmail(userEmail).orElse(null);
            interview.setUser(user);
        }

        return interviewRepository.save(interview);
    }

    public Interview startInterview(String type, String difficulty) {
        return startInterview(type, difficulty, null, null);
    }

    /**
     * GET /api/interviews/{interviewId}/score
     * Calculates the average score across all answered questions in the interview (0 to 10 scale).
     */
    public InterviewScoreResponse getInterviewScore(Long interviewId) {
        Interview interview = interviewRepository.findById(interviewId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Interview not found with id: " + interviewId));

        List<Question> questions = questionRepository.findByInterviewIdOrderByQuestionOrderAsc(interviewId);
        List<Answer> answers = answerRepository.findByInterviewId(interviewId);

        int totalQuestions = questions.size();
        int answeredQuestions = answers.size();

        double averageScore = 0.0;
        if (!answers.isEmpty()) {
            double totalScore = answers.stream()
                    .mapToDouble(a -> a.getScore() != null ? a.getScore() : 0.0)
                    .sum();
            averageScore = Math.round((totalScore / answers.size()) * 10.0) / 10.0;
        }

        return new InterviewScoreResponse(
                interview.getId(),
                totalQuestions,
                answeredQuestions,
                averageScore,
                interview.getStatus()
        );
    }

    /**
     * GET /api/interviews/{interviewId}/report
     * Generates a comprehensive final report with question-by-question breakdowns, scores, feedback, and summary.
     */
    public InterviewReportResponse getInterviewReport(Long interviewId) {
        Interview interview = interviewRepository.findById(interviewId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Interview not found with id: " + interviewId));

        List<Question> questions = questionRepository.findByInterviewIdOrderByQuestionOrderAsc(interviewId);
        List<Answer> answers = answerRepository.findByInterviewId(interviewId);

        // Map answers by question ID
        Map<Long, Answer> answerMap = answers.stream()
                .filter(a -> a.getQuestion() != null)
                .collect(Collectors.toMap(a -> a.getQuestion().getId(), a -> a, (a1, a2) -> a2));

        List<EvaluationResponse> evaluations = new ArrayList<>();
        double totalScore = 0.0;
        int evaluatedCount = 0;

        for (Question q : questions) {
            Answer ans = answerMap.get(q.getId());
            if (ans != null) {
                evaluations.add(new EvaluationResponse(
                        ans.getId(),
                        q.getId(),
                        q.getQuestionText(),
                        ans.getUserAnswer(),
                        ans.getScore(),
                        ans.getFeedback(),
                        ans.getEvaluatedAt()
                ));
                if (ans.getScore() != null) {
                    totalScore += ans.getScore();
                    evaluatedCount++;
                }
            } else {
                evaluations.add(new EvaluationResponse(
                        null,
                        q.getId(),
                        q.getQuestionText(),
                        null,
                        0.0,
                        "Question was not answered.",
                        null
                ));
            }
        }

        double overallScore = evaluatedCount > 0 ? Math.round((totalScore / evaluatedCount) * 10.0) / 10.0 : 0.0;

        // Auto complete interview timestamp if all answered or requested
        if (interview.getCompletedAt() == null && !answers.isEmpty()) {
            interview.setStatus("COMPLETED");
            interview.setCompletedAt(LocalDateTime.now());
            interviewRepository.save(interview);
        }

        String summary;
        // Supports both 0-10 (standard) and legacy 0-100 scale
        if (overallScore >= 7.5 || overallScore >= 75) {
            summary = "Strong Performance! The candidate demonstrated excellent technical depth, concise communication, and strong problem-solving capabilities.";
        } else if (overallScore >= 5.0 || overallScore >= 50) {
            summary = "Satisfactory Performance. The candidate has solid fundamental knowledge. Recommended focusing on in-depth trade-offs and edge-case handling.";
        } else {
            summary = "Needs Improvement. Review the fundamentals for the selected domain and practice structuring answers with concrete examples.";
        }

        return new InterviewReportResponse(
                interview.getId(),
                interview.getType(),
                interview.getDifficulty(),
                interview.getStatus(),
                interview.getStartedAt(),
                interview.getCompletedAt(),
                questions.size(),
                answers.size(),
                overallScore,
                summary,
                evaluations
        );
    }
}