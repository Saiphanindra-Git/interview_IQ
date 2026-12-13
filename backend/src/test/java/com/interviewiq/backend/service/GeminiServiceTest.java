package com.interviewiq.backend.service;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import java.util.List;

import static org.junit.jupiter.api.Assertions.*;

class GeminiServiceTest {

    private GeminiService geminiService;

    @BeforeEach
    void setUp() {
        geminiService = new GeminiService();
    }

    @Test
    void test1_CompletelyWrongAnswer_YieldsLowScore() {
        // TEST 1: Clearly wrong factual claim (Spring Boot / ArrayList is a database)
        GeminiService.EvaluationResult result = geminiService.evaluateAnswer(
                "What is dependency injection in Spring Boot?",
                "Java",
                "Medium",
                "Spring Boot is used to create databases and store SQL tables."
        );

        assertTrue(result.getScore() <= 2.0, "Expected score 0-2 for completely wrong answer but got " + result.getScore());
        assertEquals("INCORRECT", result.getCorrectness());
    }

    @Test
    void test2_IrrelevantAnswer_YieldsLowScore() {
        // TEST 2: Irrelevant answer (candidate talks about background rather than answering the question)
        GeminiService.EvaluationResult result = geminiService.evaluateAnswer(
                "What is dependency injection in Spring Boot?",
                "Java",
                "Medium",
                "I like working on Java projects and I have experience with React."
        );

        assertTrue(result.getScore() <= 2.0, "Expected score 0-2 for irrelevant answer but got " + result.getScore());
        assertEquals("INCORRECT", result.getCorrectness());
    }

    @Test
    void test3_ShortButCorrectAnswer_YieldsHighScore() {
        // TEST 3: Short but conceptually accurate answer
        GeminiService.EvaluationResult result = geminiService.evaluateAnswer(
                "What is dependency injection in Spring Boot?",
                "Java",
                "Medium",
                "Dependency injection means Spring provides the required dependency to an object instead of the object creating the dependency itself."
        );

        assertTrue(result.getScore() >= 8.0, "Expected score 8-10 for short correct answer but got " + result.getScore());
        assertEquals("CORRECT", result.getCorrectness());
    }

    @Test
    void test4_PartiallyCorrectAnswer_YieldsMediumHighScore() {
        // TEST 4: Partially correct and relevant answer
        GeminiService.EvaluationResult result = geminiService.evaluateAnswer(
                "What is dependency injection in Spring Boot?",
                "Java",
                "Medium",
                "Dependency injection means Spring creates and provides objects that another class needs. It helps reduce tight coupling."
        );

        assertTrue(result.getScore() >= 7.0, "Expected solid score for partially correct answer but got " + result.getScore());
        assertEquals("CORRECT", result.getCorrectness());
    }

    @Test
    void test5_NonsenseSpeechError_YieldsLowScore() {
        // TEST 5: Repetitive speech-to-text error must not get 6.0/10
        GeminiService.EvaluationResult result = geminiService.evaluateAnswer(
                "How does Spring Boot dependency injection work?",
                "Java",
                "Medium",
                "how how do how how do how spring how do spring boots dependency"
        );

        assertTrue(result.getScore() <= 2.0, "Expected score 0-2 for repetitive speech error but got " + result.getScore());
        assertEquals("INCORRECT", result.getCorrectness());
    }

    @Test
    void test6_QuestionGeneration_ThrowsExceptionWhenApiKeyMissing() {
        GeminiService serviceWithoutKey = new GeminiService();
        // Reflection to clear apiKey
        try {
            java.lang.reflect.Field field = GeminiService.class.getDeclaredField("apiKey");
            field.setAccessible(true);
            field.set(serviceWithoutKey, "");
        } catch (Exception ignored) {}

        assertThrows(org.springframework.web.server.ResponseStatusException.class, () -> {
            serviceWithoutKey.generateQuestions(
                    "Java Developer",
                    "TECHNICAL",
                    "MEDIUM",
                    "Java, Spring Boot",
                    List.of(),
                    5
            );
        });
    }

    @Test
    void test7_QuestionGeneration_ThrowsExceptionOnInvalidKey() {
        GeminiService serviceWithBadKey = new GeminiService();
        try {
            java.lang.reflect.Field field = GeminiService.class.getDeclaredField("apiKey");
            field.setAccessible(true);
            field.set(serviceWithBadKey, "INVALID_KEY_12345");
        } catch (Exception ignored) {}

        assertThrows(org.springframework.web.server.ResponseStatusException.class, () -> {
            serviceWithBadKey.generateQuestions(
                    "Java Developer",
                    "CODING",
                    "MEDIUM",
                    "Algorithms",
                    List.of(),
                    5
            );
        });
    }

    @Test
    void test8_WrongOrDummyCodeInCodingRound_YieldsLowScore() {
        // Candidate submitted dummy or wrong code for Two Sum
        String wrongCode = "class Solution {\n    public int[] twoSum(int[] nums, int target) {\n        // TODO\n        return null;\n    }\n}";
        GeminiService.EvaluationResult result = geminiService.evaluateAnswer(
                "Problem:\nGiven an array of integers nums and an integer target, return indices of the two numbers such that they add up to target.",
                "Coding",
                "Medium",
                wrongCode
        );

        assertTrue(result.getScore() <= 2.0, "Expected score 0-2 for wrong/dummy code but got " + result.getScore());
        assertEquals("INCORRECT", result.getCorrectness());
    }

    @Test
    void test9_BruteForceCodeInCodingRound_YieldsPartiallyCorrect() {
        // Candidate submitted O(n^2) nested loops for Two Sum
        String bruteForceCode = "class Solution {\n" +
                "    public int[] twoSum(int[] nums, int target) {\n" +
                "        for (int i = 0; i < nums.length; i++) {\n" +
                "            for (int j = i + 1; j < nums.length; j++) {\n" +
                "                if (nums[i] + nums[j] == target) {\n" +
                "                    return new int[]{i, j};\n" +
                "                }\n" +
                "            }\n" +
                "        }\n" +
                "        return new int[]{};\n" +
                "    }\n" +
                "}";

        GeminiService.EvaluationResult result = geminiService.evaluateAnswer(
                "Problem:\nGiven an array of integers nums and an integer target, return indices of the two numbers such that they add up to target.",
                "Coding",
                "Medium",
                bruteForceCode
        );

        assertTrue(result.getScore() >= 5.0 && result.getScore() <= 7.0, "Expected 5-7 for brute force but got " + result.getScore());
        assertEquals("PARTIALLY_CORRECT", result.getCorrectness());
    }

    @Test
    void test10_OptimalHashMapCodeInCodingRound_YieldsHighScore() {
        // Candidate submitted optimal O(n) HashMap solution for Two Sum
        String optimalCode = "class Solution {\n" +
                "    public int[] twoSum(int[] nums, int target) {\n" +
                "        Map<Integer, Integer> map = new HashMap<>();\n" +
                "        for (int i = 0; i < nums.length; i++) {\n" +
                "            int complement = target - nums[i];\n" +
                "            if (map.containsKey(complement)) {\n" +
                "                return new int[]{map.get(complement), i};\n" +
                "            }\n" +
                "            map.put(nums[i], i);\n" +
                "        }\n" +
                "        return new int[]{};\n" +
                "    }\n" +
                "}";

        GeminiService.EvaluationResult result = geminiService.evaluateAnswer(
                "Problem:\nGiven an array of integers nums and an integer target, return indices of the two numbers such that they add up to target.",
                "Coding",
                "Medium",
                optimalCode
        );

        assertTrue(result.getScore() >= 9.0, "Expected >= 9 for optimal HashMap solution but got " + result.getScore());
        assertEquals("CORRECT", result.getCorrectness());
    }
}
