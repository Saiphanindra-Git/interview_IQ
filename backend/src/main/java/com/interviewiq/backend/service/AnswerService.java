package com.interviewiq.backend.service;

import com.interviewiq.backend.dto.AnswerRequest;
import com.interviewiq.backend.dto.EvaluationResponse;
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
import java.util.List;

@Service
public class AnswerService {

    private final AnswerRepository answerRepository;
    private final InterviewRepository interviewRepository;
    private final QuestionRepository questionRepository;
    private final UserRepository userRepository;
    private final GeminiService geminiService;

    public AnswerService(
            AnswerRepository answerRepository,
            InterviewRepository interviewRepository,
            QuestionRepository questionRepository,
            UserRepository userRepository,
            GeminiService geminiService) {
        this.answerRepository = answerRepository;
        this.interviewRepository = interviewRepository;
        this.questionRepository = questionRepository;
        this.userRepository = userRepository;
        this.geminiService = geminiService;
    }

    /**
     * Submits a candidate's answer for a question in an interview.
     * Evaluates the answer using Gemini AI and returns an EvaluationResponse.
     */
    public EvaluationResponse submitAnswer(AnswerRequest request, String userEmail) {
        Interview interview = interviewRepository.findById(request.getInterviewId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Interview not found with id: " + request.getInterviewId()));

        Question question = questionRepository.findById(request.getQuestionId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Question not found with id: " + request.getQuestionId()));

        User user = null;
        if (userEmail != null && !userEmail.isBlank()) {
            user = userRepository.findByEmail(userEmail).orElse(null);
        }
        if (user == null && interview.getUser() != null) {
            user = interview.getUser();
        }

        // Check if an answer for this question and interview already exists (update or create)
        Answer answer = answerRepository.findByInterviewIdAndQuestionId(interview.getId(), question.getId())
                .orElse(new Answer());

        String rawAns = request.getUserAnswer() != null ? request.getUserAnswer().trim() : "";
        String combinedAnswer = !rawAns.isEmpty() ? rawAns : "No answer provided.";
        if (request.getApproach() != null && !request.getApproach().isBlank()) {
            combinedAnswer = "CODE SOLUTION:\n" + rawAns + "\n\nCANDIDATE'S EXPLAINED APPROACH:\n" + request.getApproach().trim();
        }

        answer.setInterview(interview);
        answer.setQuestion(question);
        answer.setUser(user);
        answer.setUserAnswer(combinedAnswer);
        answer.setSubmittedAt(LocalDateTime.now());

        // Auto-evaluate the submitted answer via Gemini
        GeminiService.EvaluationResult evalResult = geminiService.evaluateAnswer(
                question.getQuestionText(),
                question.getCategory(),
                question.getDifficulty(),
                combinedAnswer
        );

        answer.setScore(evalResult.getScore());
        answer.setFeedback(evalResult.getFullFormattedFeedback());
        answer.setEvaluatedAt(LocalDateTime.now());

        Answer saved = answerRepository.save(answer);

        return new EvaluationResponse(
                saved.getId(),
                question.getId(),
                question.getQuestionText(),
                saved.getUserAnswer(),
                saved.getScore(),
                saved.getFeedback(),
                evalResult.getCorrectness(),
                evalResult.getMissingPoints(),
                saved.getEvaluatedAt()
        );
    }

    /**
     * Re-evaluates an existing answer by answer ID.
     */
    public EvaluationResponse evaluateAnswer(Long answerId) {
        Answer answer = answerRepository.findById(answerId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Answer not found with id: " + answerId));

        Question question = answer.getQuestion();
        String questionText = question != null ? question.getQuestionText() : "Interview Question";
        String category = question != null ? question.getCategory() : "General";
        String difficulty = question != null ? question.getDifficulty() : "Medium";

        GeminiService.EvaluationResult evalResult = geminiService.evaluateAnswer(
                questionText,
                category,
                difficulty,
                answer.getUserAnswer()
        );

        answer.setScore(evalResult.getScore());
        answer.setFeedback(evalResult.getFullFormattedFeedback());
        answer.setEvaluatedAt(LocalDateTime.now());

        Answer saved = answerRepository.save(answer);

        return new EvaluationResponse(
                saved.getId(),
                question != null ? question.getId() : null,
                questionText,
                saved.getUserAnswer(),
                saved.getScore(),
                saved.getFeedback(),
                evalResult.getCorrectness(),
                evalResult.getMissingPoints(),
                saved.getEvaluatedAt()
        );
    }

    public List<Answer> getAnswersByInterview(Long interviewId) {
        return answerRepository.findByInterviewId(interviewId);
    }
}
