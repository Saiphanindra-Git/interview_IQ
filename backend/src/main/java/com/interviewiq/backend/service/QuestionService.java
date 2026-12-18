package com.interviewiq.backend.service;

import com.interviewiq.backend.entity.Interview;
import com.interviewiq.backend.entity.Question;
import com.interviewiq.backend.entity.Resume;
import com.interviewiq.backend.entity.User;
import com.interviewiq.backend.repository.InterviewRepository;
import com.interviewiq.backend.repository.QuestionRepository;
import com.interviewiq.backend.repository.ResumeRepository;
import com.interviewiq.backend.repository.UserRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import java.util.ArrayList;
import java.util.Collections;
import java.util.HashSet;
import java.util.List;
import java.util.Locale;
import java.util.Optional;
import java.util.Set;

@Service
public class QuestionService {

    private final QuestionRepository questionRepository;
    private final InterviewRepository interviewRepository;
    private final ResumeRepository resumeRepository;
    private final UserRepository userRepository;
    private final GeminiService geminiService;

    public QuestionService(
            QuestionRepository questionRepository,
            InterviewRepository interviewRepository,
            ResumeRepository resumeRepository,
            UserRepository userRepository,
            GeminiService geminiService) {
        this.questionRepository = questionRepository;
        this.interviewRepository = interviewRepository;
        this.resumeRepository = resumeRepository;
        this.userRepository = userRepository;
        this.geminiService = geminiService;
    }

    public Question addQuestion(
            Long interviewId,
            String questionText,
            String category,
            String difficulty,
            int questionOrder) {

        Interview interview = interviewRepository.findById(interviewId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Interview not found with id: " + interviewId));

        Question question = new Question();
        question.setQuestionText(questionText);
        question.setCategory(category);
        question.setDifficulty(difficulty);
        question.setQuestionOrder(questionOrder);
        question.setInterview(interview);
        return questionRepository.save(question);
    }

    /**
     * Automatically generates tailored interview questions using Gemini AI
     * based on the candidate's extracted resume text, job role, and difficulty.
     * Guaranteed to generate a fresh set and isolate questions per interview.
     */
    public List<Question> generateQuestionsForInterview(Long interviewId, Long resumeId, int count, String userEmail, String customJobRole) {
        Interview interview = interviewRepository.findById(interviewId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Interview not found with id: " + interviewId));

        // 1. Resolve User
        User user = null;
        if (userEmail != null && !userEmail.isBlank()) {
            user = userRepository.findByEmail(userEmail).orElse(null);
        }
        if (user == null && interview.getUser() != null) {
            user = interview.getUser();
        }

        // 2. Resolve Candidate's Resume
        String resumeText = "";
        if (resumeId != null) {
            Resume resume = resumeRepository.findById(resumeId)
                    .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Resume not found with id: " + resumeId));
            resumeText = resume.getExtractedText() != null ? resume.getExtractedText() : "";
        } else if (user != null) {
            List<Resume> userResumes = resumeRepository.findByUserIdOrderByUploadedAtDesc(user.getId());
            if (!userResumes.isEmpty()) {
                resumeText = userResumes.get(0).getExtractedText() != null ? userResumes.get(0).getExtractedText() : "";
            }
        }

        if (resumeText.isBlank()) {
            // Fallback to most recent uploaded resume if available
            resumeText = resumeRepository.findTopByOrderByUploadedAtDesc()
                    .map(Resume::getExtractedText)
                    .orElse("");
        }

        // 3. Resolve Target Job Role
        String effectiveJobRole = "Software Developer";
        if (customJobRole != null && !customJobRole.isBlank()) {
            effectiveJobRole = customJobRole.trim();
        } else if (interview.getJobRole() != null && !interview.getJobRole().isBlank()) {
            effectiveJobRole = interview.getJobRole().trim();
        }

        String roundType = interview.getType() != null ? interview.getType().trim().toUpperCase() : "TECHNICAL";
        boolean isCodingRound = roundType.contains("COD") || roundType.contains("LEET") || roundType.contains("DSA") || roundType.contains("PROGRAM");
        if (isCodingRound) {
            roundType = "CODING";
        }

        // 4. Retrieve Previous Question Texts as Negative Context (to prevent duplicate questions)
        List<String> previousQuestions = questionRepository.findAll().stream()
                .map(Question::getQuestionText)
                .filter(q -> q != null && !q.isBlank())
                .distinct()
                .limit(40)
                .toList();

        int targetCount = (count > 0 && count <= 15) ? count : 5;

        // 5. Generate Fresh Questions via Gemini (with local fallback if API key is missing or Gemini fails)
        System.out.println("[QuestionService.generateQuestionsForInterview] Requesting questions for interviewId=" + interviewId + ", roundType='" + roundType + "', isCodingRound=" + isCodingRound);
        List<GeminiService.GeneratedQuestion> generatedList;
        try {
            generatedList = geminiService.generateQuestions(
                    effectiveJobRole,
                    roundType,
                    interview.getDifficulty(),
                    resumeText,
                    previousQuestions,
                    targetCount
            );
            if (generatedList == null || generatedList.isEmpty()) {
                throw new IllegalStateException("Gemini returned no questions.");
            }
        } catch (Exception ex) {
            System.err.println("[QuestionService.generateQuestionsForInterview] Gemini unavailable (" + ex.getMessage() + "). Falling back to local question generator.");
            generatedList = generateFallbackQuestions(
                    effectiveJobRole,
                    roundType,
                    interview.getDifficulty(),
                    resumeText,
                    previousQuestions,
                    targetCount
            );
        }

        // 6. Save newly generated questions specifically for this Interview
        List<Question> savedQuestions = new ArrayList<>();
        int order = 1;
        for (GeminiService.GeneratedQuestion gq : generatedList) {
            Question question = new Question();
            question.setQuestionText(gq.getQuestionText());
            question.setCategory(isCodingRound ? "Coding" : (gq.getCategory() != null ? gq.getCategory() : effectiveJobRole));
            question.setDifficulty(gq.getDifficulty() != null ? gq.getDifficulty() : interview.getDifficulty());
            question.setQuestionOrder(order++);
            question.setInterview(interview);
            Question saved = questionRepository.save(question);
            savedQuestions.add(saved);
        }

        System.out.println("[QuestionService.generateQuestionsForInterview] Saved " + savedQuestions.size() + " fresh questions to DB for interviewId=" + interviewId);
        return savedQuestions;
    }

    public List<Question> generateQuestionsForInterview(Long interviewId, Long resumeId, int count) {
        return generateQuestionsForInterview(interviewId, resumeId, count, null, null);
    }

    public List<Question> getQuestionsByInterviewId(Long interviewId) {
        List<Question> list = questionRepository.findByInterviewIdOrderByQuestionOrderAsc(interviewId);
        System.out.println("[QuestionService.getQuestionsByInterviewId] Found " + list.size() + " questions in DB for interviewId=" + interviewId);
        return list;
    }

    /**
     * Generates structured fallback questions when Gemini AI is unavailable or unconfigured,
     * keeping interview setup functional across CODING, BEHAVIORAL, HR, and TECHNICAL rounds.
     */
    private List<GeminiService.GeneratedQuestion> generateFallbackQuestions(
            String jobRole,
            String roundType,
            String difficulty,
            String resumeText,
            List<String> previousQuestions,
            int count) {

        String safeRole = (jobRole != null && !jobRole.isBlank()) ? jobRole.trim() : "Software Developer";
        String safeDiff = (difficulty != null && !difficulty.isBlank()) ? difficulty.trim().toUpperCase(Locale.ROOT) : "MEDIUM";
        String typeUpper = (roundType != null) ? roundType.trim().toUpperCase(Locale.ROOT) : "TECHNICAL";
        String lowerResume = (resumeText != null) ? resumeText.toLowerCase(Locale.ROOT) : "";

        List<GeminiService.GeneratedQuestion> pool;
        if (typeUpper.contains("COD") || typeUpper.contains("LEET") || typeUpper.contains("DSA") || typeUpper.contains("PROGRAM")) {
            pool = buildCodingFallbackPool(safeDiff);
        } else if (typeUpper.contains("HR")) {
            pool = buildHrFallbackPool(safeRole, safeDiff);
        } else if (typeUpper.contains("BEHAVIOR") || typeUpper.contains("STAR")) {
            pool = buildBehavioralFallbackPool(safeRole, safeDiff);
        } else {
            pool = buildTechnicalFallbackPool(safeRole, safeDiff, lowerResume);
        }

        return selectNonRepeatingQuestions(pool, previousQuestions, count);
    }

    private List<GeminiService.GeneratedQuestion> selectNonRepeatingQuestions(
            List<GeminiService.GeneratedQuestion> pool,
            List<String> previousQuestions,
            int count) {

        int target = count > 0 ? count : 5;
        Set<String> seen = new HashSet<>();
        if (previousQuestions != null) {
            for (String prev : previousQuestions) {
                if (prev != null && !prev.isBlank()) {
                    seen.add(prev.trim().toLowerCase(Locale.ROOT));
                }
            }
        }

        List<GeminiService.GeneratedQuestion> selected = new ArrayList<>();
        for (GeminiService.GeneratedQuestion candidate : pool) {
            if (selected.size() >= target) {
                break;
            }
            String normalized = candidate.getQuestionText().trim().toLowerCase(Locale.ROOT);
            if (!seen.contains(normalized)) {
                selected.add(candidate);
            }
        }

        // Top up from the pool if all variants were previously asked
        for (GeminiService.GeneratedQuestion candidate : pool) {
            if (selected.size() >= target) {
                break;
            }
            if (!selected.contains(candidate)) {
                selected.add(candidate);
            }
        }
        return selected;
    }

    private List<GeminiService.GeneratedQuestion> buildCodingFallbackPool(String difficulty) {
        return List.of(
                new GeminiService.GeneratedQuestion(
                        "Problem:\nTwo Sum — Given an array of integers nums and an integer target, return indices of the two numbers such that they add up to target.\n\nInput:\nint[] nums, int target\n\nExpected Output:\nint[] containing the two 0-based indices\n\nConstraints:\n2 <= nums.length <= 10^4, O(n) time complexity expected.\n\nExample 1:\nInput: nums = [2, 7, 11, 15], target = 9\nOutput: [0, 1]\n\nExample 2:\nInput: nums = [3, 2, 4], target = 6\nOutput: [1, 2]",
                        "Coding", difficulty),
                new GeminiService.GeneratedQuestion(
                        "Problem:\nValid Parentheses — Given a string s containing only '(', ')', '{', '}', '[' and ']', determine if the input string has valid, properly nested brackets.\n\nInput:\nString s\n\nExpected Output:\nboolean (true if valid, false otherwise)\n\nConstraints:\n1 <= s.length <= 10^4, O(n) time and O(n) space complexity.\n\nExample 1:\nInput: s = \"()[]{}\"\nOutput: true\n\nExample 2:\nInput: s = \"(]\"\nOutput: false",
                        "Coding", difficulty),
                new GeminiService.GeneratedQuestion(
                        "Problem:\nMaximum Subarray — Given an integer array nums, find the contiguous subarray with the largest sum and return its sum using Kadane's algorithm.\n\nInput:\nint[] nums\n\nExpected Output:\nint representing the maximum subarray sum\n\nConstraints:\n1 <= nums.length <= 10^5, O(n) time and O(1) extra space.\n\nExample 1:\nInput: nums = [-2, 1, -3, 4, -1, 2, 1, -5, 4]\nOutput: 6\n\nExample 2:\nInput: nums = [1]\nOutput: 1",
                        "Coding", difficulty),
                new GeminiService.GeneratedQuestion(
                        "Problem:\nBest Time to Buy and Sell Stock — Given an array prices where prices[i] is the stock price on day i, return the maximum profit achievable from one buy followed by one sell.\n\nInput:\nint[] prices\n\nExpected Output:\nint maximum profit (0 if no profit possible)\n\nConstraints:\n1 <= prices.length <= 10^5, O(n) time and O(1) space.\n\nExample 1:\nInput: prices = [7, 1, 5, 3, 6, 4]\nOutput: 5\n\nExample 2:\nInput: prices = [7, 6, 4, 3, 1]\nOutput: 0",
                        "Coding", difficulty),
                new GeminiService.GeneratedQuestion(
                        "Problem:\nLongest Substring Without Repeating Characters — Given a string s, find the length of the longest substring without duplicate characters.\n\nInput:\nString s\n\nExpected Output:\nint length of the longest unique-character substring\n\nConstraints:\n0 <= s.length <= 5 * 10^4, O(n) sliding window time complexity.\n\nExample 1:\nInput: s = \"abcabcbb\"\nOutput: 3\n\nExample 2:\nInput: s = \"bbbbb\"\nOutput: 1",
                        "Coding", difficulty),
                new GeminiService.GeneratedQuestion(
                        "Problem:\nSubarray Sum Equals K — Given an integer array nums and an integer k, return the total number of contiguous subarrays whose sum equals k.\n\nInput:\nint[] nums, int k\n\nExpected Output:\nint count of subarrays\n\nConstraints:\n1 <= nums.length <= 2 * 10^4, O(n) prefix-sum HashMap solution.\n\nExample 1:\nInput: nums = [1, 1, 1], k = 2\nOutput: 2\n\nExample 2:\nInput: nums = [1, 2, 3], k = 3\nOutput: 2",
                        "Coding", difficulty),
                new GeminiService.GeneratedQuestion(
                        "Problem:\nBinary Search — Given a sorted integer array nums in ascending order and a target integer, return the index of target or -1 if not found.\n\nInput:\nint[] nums, int target\n\nExpected Output:\nint index of target or -1\n\nConstraints:\n1 <= nums.length <= 10^4, O(log n) time complexity.\n\nExample 1:\nInput: nums = [-1, 0, 3, 5, 9, 12], target = 9\nOutput: 4\n\nExample 2:\nInput: nums = [-1, 0, 3, 5, 9, 12], target = 2\nOutput: -1",
                        "Coding", difficulty)
        );
    }

    private List<GeminiService.GeneratedQuestion> buildTechnicalFallbackPool(String jobRole, String difficulty, String lowerResume) {
        List<GeminiService.GeneratedQuestion> pool = new ArrayList<>();
        pool.add(new GeminiService.GeneratedQuestion(
                "Explain ACID properties in relational databases and how transaction isolation levels prevent anomalies like dirty reads.",
                "DBMS", difficulty));
        pool.add(new GeminiService.GeneratedQuestion(
                "What is the difference between a process and a thread, and how does the OS prevent deadlocks?",
                "OS", difficulty));
        pool.add(new GeminiService.GeneratedQuestion(
                "Compare TCP and UDP, and briefly walk through the TCP three-way handshake.",
                "CN", difficulty));
        pool.add(new GeminiService.GeneratedQuestion(
                "Compare ArrayList and LinkedList in terms of internal memory layout, random access, and insertion complexity.",
                "OOPS", difficulty));

        if (lowerResume.contains("spring") || jobRole.toLowerCase(Locale.ROOT).contains("java")) {
            pool.add(new GeminiService.GeneratedQuestion(
                    "What is dependency injection in Spring Boot, and how does it reduce tight coupling in backend services?",
                    "Project & Architecture", difficulty));
            pool.add(new GeminiService.GeneratedQuestion(
                    "Explain the difference between optimistic locking and pessimistic locking when handling concurrent database updates.",
                    "DBMS", difficulty));
        } else if (lowerResume.contains("react") || jobRole.toLowerCase(Locale.ROOT).contains("front")) {
            pool.add(new GeminiService.GeneratedQuestion(
                    "How does React's Virtual DOM reconciliation work, and when would you use React.memo or useCallback?",
                    "Project & Architecture", difficulty));
        }

        pool.add(new GeminiService.GeneratedQuestion(
                "How would you design a scalable REST API for " + jobRole + " workloads using caching and database indexing?",
                "Project & Architecture", difficulty));
        pool.add(new GeminiService.GeneratedQuestion(
                "Explain the SOLID design principles with a practical example of polymorphism or the Strategy pattern.",
                "OOPS", difficulty));
        return pool;
    }

    private List<GeminiService.GeneratedQuestion> buildBehavioralFallbackPool(String jobRole, String difficulty) {
        return List.of(
                new GeminiService.GeneratedQuestion(
                        "Tell me about a time when you had to resolve a technical disagreement with a teammate while working toward a deadline. (STAR)",
                        "Behavioral", difficulty),
                new GeminiService.GeneratedQuestion(
                        "Describe a situation where a feature or production deployment failed unexpectedly and how you took ownership to fix it. (STAR)",
                        "Behavioral", difficulty),
                new GeminiService.GeneratedQuestion(
                        "Tell me about a challenging " + jobRole + " project where requirements changed midway and how you adapted. (STAR)",
                        "Behavioral", difficulty),
                new GeminiService.GeneratedQuestion(
                        "Describe a time when you proactively improved code quality, performance, or developer workflows on a team. (STAR)",
                        "Behavioral", difficulty),
                new GeminiService.GeneratedQuestion(
                        "Tell me about a time you had to learn an unfamiliar technology quickly to deliver a critical task. (STAR)",
                        "Behavioral", difficulty)
        );
    }

    private List<GeminiService.GeneratedQuestion> buildHrFallbackPool(String jobRole, String difficulty) {
        return List.of(
                new GeminiService.GeneratedQuestion(
                        "Walk me through your background and what motivates you to pursue this " + jobRole + " role.",
                        "HR", difficulty),
                new GeminiService.GeneratedQuestion(
                        "What are your strongest engineering skills, and what area are you currently focusing on improving?",
                        "HR", difficulty),
                new GeminiService.GeneratedQuestion(
                        "What kind of team culture and collaboration style helps you do your best work?",
                        "HR", difficulty),
                new GeminiService.GeneratedQuestion(
                        "Tell me about a project on your resume that you are most proud of and why it was impactful.",
                        "HR", difficulty),
                new GeminiService.GeneratedQuestion(
                        "Where do you see your technical career growing over the next two to three years?",
                        "HR", difficulty)
        );
    }
}