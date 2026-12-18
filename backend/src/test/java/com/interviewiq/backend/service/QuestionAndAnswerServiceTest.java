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
import com.interviewiq.backend.repository.ResumeRepository;
import com.interviewiq.backend.repository.UserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class QuestionAndAnswerServiceTest {

    @Mock
    private QuestionRepository questionRepository;

    @Mock
    private InterviewRepository interviewRepository;

    @Mock
    private ResumeRepository resumeRepository;

    @Mock
    private UserRepository userRepository;

    @Mock
    private AnswerRepository answerRepository;

    @Mock
    private GeminiService geminiService;

    private QuestionService questionService;
    private AnswerService answerService;

    @BeforeEach
    void setUp() {
        questionService = new QuestionService(
                questionRepository,
                interviewRepository,
                resumeRepository,
                userRepository,
                geminiService
        );

        answerService = new AnswerService(
                answerRepository,
                interviewRepository,
                questionRepository,
                userRepository,
                geminiService
        );
    }

    @Test
    void testQuestionGenerationSavesFreshQuestionsUnderInterview() {
        Interview interview = new Interview();
        interview.setType("TECHNICAL");
        interview.setDifficulty("MEDIUM");
        interview.setJobRole("Java Backend Developer");

        when(interviewRepository.findById(1L)).thenReturn(Optional.of(interview));
        when(questionRepository.findAll()).thenReturn(List.of());

        List<GeminiService.GeneratedQuestion> mockGenerated = List.of(
                new GeminiService.GeneratedQuestion("Explain JVM memory architecture.", "Java", "MEDIUM"),
                new GeminiService.GeneratedQuestion("How does Spring transactional rollback operate?", "Spring Boot", "MEDIUM")
        );
        when(geminiService.generateQuestions(anyString(), anyString(), anyString(), anyString(), anyList(), anyInt()))
                .thenReturn(mockGenerated);

        when(questionRepository.save(any(Question.class))).thenAnswer(invocation -> invocation.getArgument(0));

        List<Question> result = questionService.generateQuestionsForInterview(1L, null, 2, "user@example.com", "Java Backend Developer");

        assertEquals(2, result.size());
        assertEquals("Explain JVM memory architecture.", result.get(0).getQuestionText());
        assertEquals(interview, result.get(0).getInterview());
        assertEquals(1, result.get(0).getQuestionOrder());
        assertEquals(2, result.get(1).getQuestionOrder());
        verify(questionRepository, times(2)).save(any(Question.class));
    }

    @Test
    void testAnswerSubmissionSavesGeminiEvaluationScoreAndFeedback() {
        Interview interview = new Interview();
        Question question = new Question();
        question.setQuestionText("What is polymophism?");
        question.setCategory("OOP");
        question.setDifficulty("EASY");

        when(interviewRepository.findById(10L)).thenReturn(Optional.of(interview));
        when(questionRepository.findById(20L)).thenReturn(Optional.of(question));
        when(answerRepository.findByInterviewIdAndQuestionId(any(), any())).thenReturn(Optional.empty());

        GeminiService.EvaluationResult mockEval = new GeminiService.EvaluationResult(
                1.5,
                "The answer is incorrect. Polymorphism allows objects to take multiple forms, not store database records.",
                "INCORRECT",
                List.of("Method overloading and overriding", "Dynamic method dispatch")
        );
        when(geminiService.evaluateAnswer(anyString(), anyString(), anyString(), anyString())).thenReturn(mockEval);

        when(answerRepository.save(any(Answer.class))).thenAnswer(invocation -> {
            Answer ans = invocation.getArgument(0);
            ans.setId(100L);
            return ans;
        });

        AnswerRequest request = new AnswerRequest();
        request.setInterviewId(10L);
        request.setQuestionId(20L);
        request.setUserAnswer("Polymorphism stores database tables in RAM.");

        EvaluationResponse response = answerService.submitAnswer(request, "candidate@example.com");

        assertNotNull(response);
        assertEquals(1.5, response.getScore());
        assertEquals("INCORRECT", response.getCorrectness());
        assertTrue(response.getFeedback().contains("Polymorphism allows objects to take multiple forms"));
        assertEquals(2, response.getMissingPoints().size());
        verify(answerRepository).save(any(Answer.class));
    }

    @Test
    void testCodingRoundPassesCodingTypeToGeminiServiceAndSetsCodingCategory() {
        Interview interview = new Interview();
        interview.setType("CODING");
        interview.setDifficulty("MEDIUM");
        interview.setJobRole("Java Developer");

        when(interviewRepository.findById(50L)).thenReturn(Optional.of(interview));
        when(questionRepository.findAll()).thenReturn(List.of());

        List<GeminiService.GeneratedQuestion> mockCodingQuestions = List.of(
                new GeminiService.GeneratedQuestion(
                        "Problem:\nGiven an array nums and target, return indices.\n\nInput:\nnums=[2,7], target=9\n\nExpected Output:\n[0,1]\n\nConstraints:\nO(n)\n\nExample:\nInput: nums=[2,7], target=9\nOutput: [0,1]",
                        "Coding",
                        "EASY"
                )
        );

        when(geminiService.generateQuestions(eq("Java Developer"), eq("CODING"), eq("MEDIUM"), anyString(), anyList(), eq(5)))
                .thenReturn(mockCodingQuestions);

        when(questionRepository.save(any(Question.class))).thenAnswer(invocation -> invocation.getArgument(0));

        List<Question> saved = questionService.generateQuestionsForInterview(50L, null, 5, "dev@test.com", "Java Developer");

        assertEquals(1, saved.size());
        assertEquals("Coding", saved.get(0).getCategory());
        assertTrue(saved.get(0).getQuestionText().contains("Problem:"));
        assertTrue(saved.get(0).getQuestionText().contains("Expected Output:"));

        // Verify that CODING was explicitly sent to GeminiService
        verify(geminiService).generateQuestions(eq("Java Developer"), eq("CODING"), eq("MEDIUM"), anyString(), anyList(), eq(5));
    }

    @Test
    void testQuestionGenerationFallsBackLocallyWhenGeminiThrows() {
        Interview technicalInterview = new Interview();
        technicalInterview.setType("TECHNICAL");
        technicalInterview.setDifficulty("MEDIUM");
        technicalInterview.setJobRole("Java Developer");

        when(interviewRepository.findById(70L)).thenReturn(Optional.of(technicalInterview));
        when(questionRepository.findAll()).thenReturn(List.of());
        when(geminiService.generateQuestions(anyString(), anyString(), anyString(), anyString(), anyList(), anyInt()))
                .thenThrow(new org.springframework.web.server.ResponseStatusException(
                        org.springframework.http.HttpStatus.INTERNAL_SERVER_ERROR,
                        "Gemini API key is not configured"
                ));
        when(questionRepository.save(any(Question.class))).thenAnswer(invocation -> invocation.getArgument(0));

        List<Question> saved = questionService.generateQuestionsForInterview(70L, null, 5, "dev@test.com", "Java Developer");

        assertEquals(5, saved.size());
        assertEquals(1, saved.get(0).getQuestionOrder());
        assertEquals(5, saved.get(4).getQuestionOrder());
        verify(questionRepository, times(5)).save(any(Question.class));
    }
}
