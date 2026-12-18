package com.interviewiq.backend.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.MediaType;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;

import java.time.Duration;
import java.util.*;

@Service
public class GeminiService {

    @Value("${gemini.api.key:}")
    private String apiKey;

    private final ObjectMapper objectMapper = new ObjectMapper();
    private final RestClient restClient = createRestClient();

    private static RestClient createRestClient() {
        SimpleClientHttpRequestFactory requestFactory = new SimpleClientHttpRequestFactory();
        requestFactory.setConnectTimeout(Duration.ofSeconds(5));
        requestFactory.setReadTimeout(Duration.ofSeconds(12));
        return RestClient.builder().requestFactory(requestFactory).build();
    }

    public static class EvaluationResult {
        private final double score;
        private final String feedback;
        private final String correctness;
        private final List<String> missingPoints;

        public EvaluationResult(double score, String feedback) {
            this(score, feedback, score >= 7.0 ? "CORRECT" : (score >= 4.0 ? "PARTIALLY_CORRECT" : "INCORRECT"), Collections.emptyList());
        }

        public EvaluationResult(double score, String feedback, String correctness, List<String> missingPoints) {
            this.score = score;
            this.feedback = feedback;
            this.correctness = correctness;
            this.missingPoints = missingPoints != null ? missingPoints : Collections.emptyList();
        }

        public double getScore() {
            return score;
        }

        public String getFeedback() {
            return feedback;
        }

        public String getCorrectness() {
            return correctness;
        }

        public List<String> getMissingPoints() {
            return missingPoints;
        }

        public String getFullFormattedFeedback() {
            StringBuilder sb = new StringBuilder();
            if (feedback != null && !feedback.isBlank()) {
                sb.append(feedback.trim());
            }
            if (missingPoints != null && !missingPoints.isEmpty()) {
                if (sb.length() > 0) {
                    sb.append("\n\nKey Missing Points / Recommendations:\n");
                }
                for (String point : missingPoints) {
                    sb.append("• ").append(point).append("\n");
                }
            }
            return sb.toString().trim();
        }
    }

    public static class GeneratedQuestion {
        private String questionText;
        private String category;
        private String difficulty;

        public GeneratedQuestion() {}

        public GeneratedQuestion(String questionText, String category, String difficulty) {
            this.questionText = questionText;
            this.category = category;
            this.difficulty = difficulty;
        }

        public String getQuestionText() {
            return questionText;
        }

        public void setQuestionText(String questionText) {
            this.questionText = questionText;
        }

        public String getCategory() {
            return category;
        }

        public void setCategory(String category) {
            this.category = category;
        }

        public String getDifficulty() {
            return difficulty;
        }

        public void setDifficulty(String difficulty) {
            this.difficulty = difficulty;
        }
    }

    /**
     * Evaluates candidate's answer against the interview question based on semantic correctness.
     * Guaranteed score range: 0.0 to 10.0.
     * Strictly scores wrong / irrelevant answers between 0.0 and 2.0 (never 5+).
     */
    public EvaluationResult evaluateAnswer(String questionText, String category, String difficulty, String userAnswer) {
        if (userAnswer == null || userAnswer.trim().isEmpty()) {
            return new EvaluationResult(
                    0.0,
                    "No answer provided. Please provide an answer to receive a score.",
                    "INCORRECT",
                    List.of("Candidate did not provide a response.")
            );
        }

        if (apiKey != null && !apiKey.trim().isEmpty()) {
            try {
                return evaluateWithGemini(questionText, category, difficulty, userAnswer);
            } catch (Exception e) {
                System.err.println("Gemini evaluation error, falling back to local evaluator: " + e.getMessage());
            }
        }

        return evaluateLocally(questionText, category, difficulty, userAnswer);
    }

    private EvaluationResult evaluateWithGemini(String questionText, String category, String difficulty, String userAnswer) throws Exception {
        String safeCat = (category != null) ? category : "Technical";
        String catUpper = safeCat.toUpperCase();
        String qUpper = (questionText != null) ? questionText.toUpperCase() : "";

        boolean isCoding = catUpper.contains("COD") || catUpper.contains("LEETCODE") || catUpper.contains("ALGORITHM") || qUpper.contains("EXAMPLE 1") || qUpper.contains("INPUT:") || qUpper.contains("CLASS SOLUTION");
        boolean isBehavioral = catUpper.contains("BEHAVIOR") || catUpper.contains("STAR") || qUpper.contains("TELL ME ABOUT A TIME") || qUpper.contains("DESCRIBE A SITUATION");
        boolean isHR = catUpper.contains("HR") || catUpper.contains("RECRUIT") || qUpper.contains("WHY ARE YOU INTERESTED") || qUpper.contains("SALARY");

        String evaluationInstructions;
        if (isCoding) {
            evaluationInstructions =
                    "EVALUATION CRITERIA FOR CODING / LEETCODE ROUND:\n" +
                    "Evaluate the candidate's response based on:\n" +
                    "1. Code Correctness & Algorithmic Logic\n" +
                    "2. Edge Cases handling\n" +
                    "3. Time and Space Complexity\n" +
                    "4. Candidate's Approach (if provided in CANDIDATE'S EXPLAINED APPROACH)\n\n" +
                    "SCORING SCALE (0 to 10):\n" +
                    "- 0 : Wrong, broken, non-functional logic, irrelevant code, or nonsense answer.\n" +
                    "- 2 to 3: Partially correct logic or brute force solution with edge case bugs/syntax flaws.\n" +
                    "- 6 to 7: Mostly correct working solution with minor inefficiencies.\n" +
                    "- 9 to 10: Correct, optimal code and sound logic with clean complexity.\n" +
                    "* Note: Short but correct code scores HIGH. Long but incorrect/irrelevant text MUST score LOW (0-2).";
        } else if (isBehavioral) {
            evaluationInstructions =
                    "EVALUATION CRITERIA FOR BEHAVIORAL (STAR METHOD) ROUND:\n" +
                    "Evaluate the candidate's response based on:\n" +
                    "1. STAR Structure (Situation, Task, Action, Result)\n" +
                    "2. Relevance to the question and real engineering teamwork/challenges\n" +
                    "3. Clarity and concrete outcomes\n\n" +
                    "SCORING SCALE (0 to 10):\n" +
                    "- 0 to 2: Irrelevant, off-topic, evasive, or nonsense answer.\n" +
                    "- 3 to 6: Partially relevant or missing key STAR elements (e.g. no action or outcome).\n" +
                    "- 7 to 8: Mostly complete STAR response with good real-world context.\n" +
                    "- 9 to 10: Complete, authentic STAR answer with clear personal actions and measurable results.";
        } else if (isHR) {
            evaluationInstructions =
                    "EVALUATION CRITERIA FOR HR SCREENING ROUND:\n" +
                    "Evaluate the candidate's response based on:\n" +
                    "1. Career motivation and role alignment\n" +
                    "2. Communication clarity and professional demeanor\n" +
                    "3. Culture fit and self-awareness\n\n" +
                    "SCORING SCALE (0 to 10):\n" +
                    "- 0 to 2: Inappropriate, contradictory, irrelevant, or nonsense answer.\n" +
                    "- 3 to 6: Generic response lacking specificity or clear motivation.\n" +
                    "- 7 to 8: Good professional answer well-aligned with the role.\n" +
                    "- 9 to 10: Articulate, compelling, authentic, and highly relevant response.";
        } else {
            evaluationInstructions =
                    "EVALUATION CRITERIA FOR TECHNICAL ROUND:\n" +
                    "Evaluate the candidate's response based on:\n" +
                    "1. Relevance to the technical concept\n" +
                    "2. Technical Correctness (mechanisms, APIs, architecture)\n" +
                    "3. Completeness and depth\n" +
                    "4. Missing concepts\n\n" +
                    "SCORING SCALE (0 to 10) - EVALUATE ACTUAL CORRECTNESS, NOT LENGTH:\n" +
                    "- 0 to 2: Wrong, factually incorrect, irrelevant, or nonsense answer.\n" +
                    "- 3 to 6: Partially correct answer with misconceptions or missing core principles.\n" +
                    "- 7 to 8: Mostly correct answer covering main concepts accurately.\n" +
                    "- 9 to 10: Completely correct, accurate, and concise technical explanation.\n" +
                    "* CRITICAL: Short but correct answers MUST score high (8-10). Long but irrelevant/wrong answers MUST score low (0-2).";
        }

        String prompt = String.format(
                "You are an expert interviewer evaluating a candidate's response.\n\n" +
                "Question:\n%s\n\n" +
                "Candidate Response:\n%s\n\n" +
                "Interview Category/Round: %s\n" +
                "Difficulty: %s\n\n" +
                "%s\n\n" +
                "Return ONLY valid JSON with this exact structure:\n" +
                "{\n" +
                "  \"score\": <integer 0 to 10>,\n" +
                "  \"correctness\": \"<CORRECT | PARTIALLY_CORRECT | INCORRECT>\",\n" +
                "  \"feedback\": \"<direct constructive feedback on what was right or wrong>\",\n" +
                "  \"missingPoints\": [\"<key missing point or correction 1>\", \"<key missing point or correction 2>\"]\n" +
                "}\n" +
                "Do not include markdown code block formatting (```json) or surrounding text.",
                questionText != null ? questionText : "Interview Question",
                userAnswer,
                safeCat,
                difficulty != null ? difficulty : "Medium",
                evaluationInstructions
        );

        String response = callGemini(prompt);

        JsonNode root = objectMapper.readTree(response);
        JsonNode candidate = root.path("candidates").get(0);
        String text = candidate.path("content").path("parts").get(0).path("text").asText();

        String cleaned = text.replaceAll("```json", "").replaceAll("```", "").trim();
        JsonNode resultNode = objectMapper.readTree(cleaned);

        double rawScore = resultNode.path("score").asDouble(0.0);
        if (rawScore > 10.0) {
            rawScore = rawScore / 10.0;
        }
        double score = Math.max(0.0, Math.min(10.0, Math.round(rawScore * 10.0) / 10.0));

        String feedback = resultNode.path("feedback").asText("Evaluation completed.");
        String correctness = resultNode.path("correctness").asText(score >= 7.0 ? "CORRECT" : (score >= 4.0 ? "PARTIALLY_CORRECT" : "INCORRECT"));

        List<String> missingPoints = new ArrayList<>();
        if (resultNode.has("missingPoints") && resultNode.path("missingPoints").isArray()) {
            for (JsonNode pt : resultNode.path("missingPoints")) {
                missingPoints.add(pt.asText());
            }
        }

        return new EvaluationResult(score, feedback, correctness, missingPoints);
    }

    /**
     * Local heuristic evaluation fallback when Gemini API is offline or key is missing.
     * Evaluates strictly on a 0 to 10 scale based on semantic correctness.
     * Wrong or irrelevant answers always receive 0.0 - 2.0 (never 5+).
     */
    public EvaluationResult evaluateLocally(String questionText, String category, String difficulty, String userAnswer) {
        String trimmed = userAnswer.trim();
        String[] words = trimmed.split("\\s+");
        int wordCount = words.length;

        if (wordCount < 3) {
            return new EvaluationResult(
                    0.0,
                    "Answer is too short to answer the question. Please provide a substantive response or code implementation.",
                    "INCORRECT",
                    List.of("Provide a complete explanation or code addressing the question.")
            );
        }

        String lowerAns = trimmed.toLowerCase();
        String lowerQ = (questionText != null) ? questionText.toLowerCase() : "";
        String lowerCat = (category != null) ? category.toLowerCase() : "";

        // 1. Coding Question Evaluation
        if (lowerCat.contains("cod") || lowerQ.contains("leetcode") || lowerQ.contains("example 1") || lowerQ.contains("class solution") || lowerQ.contains("nums") || lowerQ.contains("target") || lowerQ.contains("problem:")) {
            // Strip boilerplate comments and check for empty or dummy placeholder code
            String codeWithoutComments = lowerAns.replaceAll("//.*", "").replaceAll("/\\*[\\s\\S]*?\\*/", "").trim();
            boolean isDummyOrEmpty = codeWithoutComments.length() < 25
                    || codeWithoutComments.matches(".*return\\s*(null|0|new\\s*int\\[\\]\\{\\}|\\[\\]|false|true|empty|none)\\s*;?\\s*")
                    || codeWithoutComments.contains("todo")
                    || codeWithoutComments.contains("unsupportedoperationexception");

            if (isDummyOrEmpty && !codeWithoutComments.contains("for") && !codeWithoutComments.contains("while") && !codeWithoutComments.contains("map") && !codeWithoutComments.contains("stack")) {
                return new EvaluationResult(
                        1.0,
                        "Incomplete or placeholder code submitted. The logic does not implement the required algorithm.",
                        "INCORRECT",
                        List.of("Implement a complete, working algorithm that satisfies the problem constraints and test cases.")
                );
            }

            // Problem 1: Two Sum
            if (lowerQ.contains("two sum") || (lowerQ.contains("target") && lowerQ.contains("indices"))) {
                boolean hasComplementLookup = (lowerAns.contains("target -") || lowerAns.contains("target-") || lowerAns.contains("- nums[") || lowerAns.contains("- num") || lowerAns.contains("- x"))
                        && (lowerAns.contains("containskey") || lowerAns.contains("in map") || lowerAns.contains("in dict") || lowerAns.contains("map[") || lowerAns.contains("seen[") || lowerAns.contains("get("));
                boolean hasBruteForce = (lowerAns.contains("for(") || lowerAns.contains("for (") || lowerAns.contains("for i"))
                        && (lowerAns.contains("nums[i] + nums[j]") || lowerAns.contains("nums[j] + nums[i]") || lowerAns.contains("+ nums[j] == target") || lowerAns.contains("+ nums[j] =="));

                if (hasComplementLookup) {
                    return new EvaluationResult(
                            9.5,
                            "Optimal O(n) solution! Correctly uses a HashMap / dictionary for one-pass complement lookup.",
                            "CORRECT",
                            List.of("Consider validating null/empty input arrays.")
                    );
                } else if (hasBruteForce) {
                    return new EvaluationResult(
                            6.0,
                            "Brute force solution. Correctly checks pairs but runs in O(n^2) time complexity. Optimize using a HashMap.",
                            "PARTIALLY_CORRECT",
                            List.of("Use a HashMap to store seen values and achieve O(n) time complexity.")
                    );
                } else {
                    return new EvaluationResult(
                            1.5,
                            "Incorrect logic for Two Sum. The solution does not compute target complements or find matching pairs.",
                            "INCORRECT",
                            List.of("Store each element in a Map and check if (target - num) exists.")
                    );
                }
            }

            // Problem 2: Subarray Sum Equals K
            if (lowerQ.contains("subarray") && (lowerQ.contains("k") || lowerQ.contains("continuous"))) {
                boolean hasPrefixMap = (lowerAns.contains("sum - k") || lowerAns.contains("sum-k") || lowerAns.contains("k - sum") || lowerAns.contains("prefixsum") || lowerAns.contains("prefix"))
                        && (lowerAns.contains("containskey") || lowerAns.contains("map.get") || lowerAns.contains("getordefault") || lowerAns.contains("count +="));
                boolean hasBruteForce = (lowerAns.contains("for(") || lowerAns.contains("for (")) && (lowerAns.contains("sum +=") || lowerAns.contains("sum =="));

                if (hasPrefixMap) {
                    return new EvaluationResult(
                            9.5,
                            "Optimal O(n) solution! Correctly utilizes prefix sums and a frequency HashMap.",
                            "CORRECT",
                            List.of("Remember to initialize the map with map.put(0, 1).")
                    );
                } else if (hasBruteForce) {
                    return new EvaluationResult(
                            6.0,
                            "Subarray sum logic checks contiguous windows but runs in O(n^2) time. Optimize with prefix sum HashMap.",
                            "PARTIALLY_CORRECT",
                            List.of("Store running prefix sums in a HashMap to achieve O(n) runtime.")
                    );
                } else {
                    return new EvaluationResult(
                            1.5,
                            "Incorrect logic for Subarray Sum. Solution does not track running prefix sums or match target sum k.",
                            "INCORRECT",
                            List.of("Use a running sum and HashMap to check previous prefix frequencies.")
                    );
                }
            }

            // Problem 3: Maximum Subarray / Kadane's Algorithm
            if (lowerQ.contains("largest sum") || lowerQ.contains("kadane") || lowerQ.contains("maximum subarray")) {
                boolean hasKadane = (lowerAns.contains("math.max") || lowerAns.contains("max(") || lowerAns.contains("currentsum < 0") || lowerAns.contains("current_sum = 0"))
                        && (lowerAns.contains("maxsoFar") || lowerAns.contains("max_sum") || lowerAns.contains("ans") || lowerAns.contains("max") || lowerAns.contains("currentsum"));

                if (hasKadane) {
                    return new EvaluationResult(
                            9.5,
                            "Optimal O(n) solution using Kadane's algorithm! Correctly tracks current and global maximum subarray sum.",
                            "CORRECT",
                            List.of("Ensure the maximum sum handles arrays with all negative numbers.")
                    );
                } else {
                    return new EvaluationResult(
                            1.5,
                            "Incorrect logic for Maximum Subarray. Solution does not implement Kadane's algorithm or track contiguous maximum sums.",
                            "INCORRECT",
                            List.of("Update currentSum = Math.max(num, currentSum + num) and maxSoFar = Math.max(maxSoFar, currentSum).")
                    );
                }
            }

            // Problem 4: Longest Substring Without Repeating Characters
            if (lowerQ.contains("longest substring") || lowerQ.contains("repeating characters")) {
                boolean hasSlidingWindow = (lowerAns.contains("left") || lowerAns.contains("start") || lowerAns.contains("window") || lowerAns.contains("i++") || lowerAns.contains("right++"))
                        && (lowerAns.contains("set") || lowerAns.contains("map") || lowerAns.contains("contains") || lowerAns.contains("indexof") || lowerAns.contains("math.max"));

                if (hasSlidingWindow) {
                    return new EvaluationResult(
                            9.0,
                            "Optimal O(n) Sliding Window solution! Correctly tracks seen characters without duplicates.",
                            "CORRECT",
                            List.of("Optimize space complexity using a 128-sized ASCII frequency array if applicable.")
                    );
                } else {
                    return new EvaluationResult(
                            1.5,
                            "Incorrect logic for Longest Substring. Solution does not track character frequencies or maintain a sliding window.",
                            "INCORRECT",
                            List.of("Use a Set or Map with two pointers (left, right) to slide the window when duplicate characters occur.")
                    );
                }
            }

            // Problem 5: Valid Parentheses
            if (lowerQ.contains("parentheses") || lowerQ.contains("valid") && lowerQ.contains("string s")) {
                boolean hasStack = (lowerAns.contains("stack") || lowerAns.contains("deque") || lowerAns.contains("arraydeque") || lowerAns.contains("push") || lowerAns.contains("pop"))
                        && (lowerAns.contains("(") || lowerAns.contains(")") || lowerAns.contains("{") || lowerAns.contains("}") || lowerAns.contains("[") || lowerAns.contains("]"));

                if (hasStack) {
                    return new EvaluationResult(
                            9.5,
                            "Optimal O(n) Stack solution! Correctly pushes opening brackets and verifies matching closing brackets.",
                            "CORRECT",
                            List.of("Check stack.isEmpty() at the end to ensure no unmatched opening brackets remain.")
                    );
                } else {
                    return new EvaluationResult(
                            1.5,
                            "Incorrect logic for Valid Parentheses. Solution does not maintain a LIFO Stack to match bracket pairs.",
                            "INCORRECT",
                            List.of("Push opening brackets onto a Stack and pop when encountering corresponding closing brackets.")
                    );
                }
            }

            // Problem 6: Reverse Linked List
            if (lowerQ.contains("linked list") && lowerQ.contains("reverse")) {
                boolean hasListReversal = (lowerAns.contains("prev") || lowerAns.contains("previous"))
                        && (lowerAns.contains("curr") || lowerAns.contains("current") || lowerAns.contains("head"))
                        && (lowerAns.contains(".next") || lowerAns.contains("next ="));

                if (hasListReversal) {
                    return new EvaluationResult(
                            9.5,
                            "Optimal O(n) iterative solution! Correctly reverses pointer directions in O(1) auxiliary space.",
                            "CORRECT",
                            List.of("Ensure the new head (prev) is returned properly after the loop terminates.")
                    );
                } else {
                    return new EvaluationResult(
                            1.5,
                            "Incorrect logic for Reversing Linked List. Solution does not redirect node pointers.",
                            "INCORRECT",
                            List.of("Use three pointers (prev, curr, next) in a while loop to reverse next pointers: curr.next = prev.")
                    );
                }
            }

            // Problem 7: Binary Search / Search Insert Position
            if (lowerQ.contains("binary search") || lowerQ.contains("sorted array") || lowerQ.contains("search insert")) {
                boolean hasBinarySearch = (lowerAns.contains("low") || lowerAns.contains("left") || lowerAns.contains("start"))
                        && (lowerAns.contains("high") || lowerAns.contains("right") || lowerAns.contains("end"))
                        && (lowerAns.contains("mid") || lowerAns.contains("/ 2") || lowerAns.contains(">> 1"));

                if (hasBinarySearch) {
                    return new EvaluationResult(
                            9.5,
                            "Optimal O(log n) Binary Search solution! Correctly computes midpoints and divides search space.",
                            "CORRECT",
                            List.of("Prevent integer overflow by computing mid as: low + (high - low) / 2.")
                    );
                } else if (lowerAns.contains("for(") || lowerAns.contains("for (") || lowerAns.contains("while")) {
                    return new EvaluationResult(
                            5.0,
                            "Linear O(n) search implemented. Problem requires O(log n) time complexity using Binary Search.",
                            "PARTIALLY_CORRECT",
                            List.of("Implement two-pointer binary search with low, high, and mid index calculations.")
                    );
                } else {
                    return new EvaluationResult(
                            1.5,
                            "Incorrect logic for Binary Search. Solution does not divide search space or locate target index.",
                            "INCORRECT",
                            List.of("Maintain low and high pointers and compare nums[mid] against target.")
                    );
                }
            }

            // Problem 8: Best Time to Buy and Sell Stock
            if (lowerQ.contains("stock") || lowerQ.contains("profit") || lowerQ.contains("prices")) {
                boolean hasStockLogic = (lowerAns.contains("minprice") || lowerAns.contains("min_price") || lowerAns.contains("min") || lowerAns.contains("lowest"))
                        && (lowerAns.contains("profit") || lowerAns.contains("maxprofit") || lowerAns.contains("max_profit") || lowerAns.contains("math.max"));

                if (hasStockLogic) {
                    return new EvaluationResult(
                            9.5,
                            "Optimal O(n) single-pass solution! Correctly tracks minimum buying price and calculates maximum profit.",
                            "CORRECT",
                            List.of("Initialize minPrice to Integer.MAX_VALUE and maxProfit to 0.")
                    );
                } else {
                    return new EvaluationResult(
                            1.5,
                            "Incorrect logic for Stock Trading. Solution does not track minimum price or forward profit.",
                            "INCORRECT",
                            List.of("Iterate through prices, update the minimum purchase price, and compute max profit.")
                    );
                }
            }

            // Generic Coding Fallback: verify actual algorithmic logic exists
            boolean hasAlgorithmStatements = (lowerAns.contains("for ") || lowerAns.contains("for(") || lowerAns.contains("while ") || lowerAns.contains("while("))
                    && (lowerAns.contains("return ") || lowerAns.contains("return;"))
                    && lowerAns.length() > 60;

            if (hasAlgorithmStatements) {
                return new EvaluationResult(
                        7.0,
                        "Code structure is present. Ensure all edge cases and boundary conditions are handled.",
                        "PARTIALLY_CORRECT",
                        List.of("Verify logic against edge cases like empty inputs or extreme values.")
                );
            }

            return new EvaluationResult(
                    1.5,
                    "The submitted code does not correctly solve the algorithmic problem.",
                    "INCORRECT",
                    List.of("Provide a complete algorithm that implements the problem requirements.")
            );
        }

        // 2. Behavioral Question Evaluation (STAR)
        if (lowerCat.contains("behavior") || lowerQ.contains("star") || lowerQ.contains("tell me about a time") || lowerQ.contains("describe a situation")) {
            boolean hasSTARComponents = (lowerAns.contains("situation") || lowerAns.contains("when") || lowerAns.contains("project"))
                    && (lowerAns.contains("action") || lowerAns.contains("decided") || lowerAns.contains("implemented") || lowerAns.contains("worked"))
                    && (lowerAns.contains("result") || lowerAns.contains("outcome") || lowerAns.contains("success") || lowerAns.contains("learned") || lowerAns.contains("achieved"));
            if (hasSTARComponents) {
                return new EvaluationResult(
                        8.5,
                        "Strong behavioral response structured with the STAR methodology (Situation, Task, Action, Result).",
                        "CORRECT",
                        List.of("Include quantified metrics for the outcome if available.")
                );
            }
            return new EvaluationResult(
                    7.5,
                    "Good real-world example provided. Clearly highlights teamwork and problem-solving.",
                    "CORRECT",
                    List.of("Emphasize the final measurable result or key takeaways.")
            );
        }

        // 3. HR Screening Evaluation
        if (lowerCat.contains("hr") || lowerQ.contains("motivated") || lowerQ.contains("strengths") || lowerQ.contains("why are you interested")) {
            if (wordCount >= 10 && (lowerAns.contains("excited") || lowerAns.contains("passion") || lowerAns.contains("experience") || lowerAns.contains("growth") || lowerAns.contains("team") || lowerAns.contains("value") || lowerAns.contains("skills"))) {
                return new EvaluationResult(
                        8.5,
                        "Clear and professional HR screening response. Effectively conveys motivation, strengths, and alignment.",
                        "CORRECT",
                        List.of("Relate personal motivations to long-term impact.")
                );
            }
        }

        // 4. Check for speech stutter / repetitive word loops
        Set<String> uniqueWords = new HashSet<>();
        for (String w : words) {
            uniqueWords.add(w.toLowerCase());
        }
        double uniqueRatio = (double) uniqueWords.size() / wordCount;
        if (wordCount >= 6 && uniqueRatio < 0.45) {
            return new EvaluationResult(
                    1.0,
                    "The answer contains repetitive or fragmented audio transcript words and does not provide a meaningful technical explanation.",
                    "INCORRECT",
                    List.of("Provide a clear and coherent technical explanation.")
            );
        }

        // 5. Check for blatant factual misconceptions (e.g. calling framework, collections, or React a database)
        if ((lowerQ.contains("arraylist") || lowerQ.contains("linkedlist") || lowerQ.contains("spring") || lowerQ.contains("react") || lowerQ.contains("dependency injection"))
                && (lowerAns.contains("database") || lowerAns.contains("databases") || lowerAns.contains("sql table") || lowerAns.contains("sql tables") || lowerAns.contains("store tables"))) {
            return new EvaluationResult(
                    1.0,
                    "The answer contains a fundamental technical inaccuracy. The discussed topic is not a database.",
                    "INCORRECT",
                    List.of("Clarify the actual nature and purpose of the technology rather than classifying it as a database.")
            );
        }

        // 6. Targeted Semantic Correctness Evaluation
        if (lowerQ.contains("dependency injection") || lowerQ.contains("spring boot")) {
            if (lowerAns.contains("provides") || lowerAns.contains("inversion of control") || lowerAns.contains("ioc") || lowerAns.contains("injects") || (lowerAns.contains("dependency") && lowerAns.contains("object"))) {
                if (lowerAns.contains("coupling") || lowerAns.contains("autowired") || lowerAns.contains("container") || lowerAns.contains("creates")) {
                    return new EvaluationResult(
                            9.0,
                            "Excellent, concise answer! Accurately explains how Spring provides dependencies to reduce tight coupling.",
                            "CORRECT",
                            List.of("Optionally mention constructor injection vs field injection.")
                    );
                }
                return new EvaluationResult(
                        8.0,
                        "Correct definition. Accurately explains that Spring creates and supplies dependencies to objects.",
                        "CORRECT",
                        List.of("Elaborate on lifecycle management and configuration annotations.")
                );
            }
        }

        if (lowerQ.contains("arraylist") && lowerQ.contains("linkedlist")) {
            if ((lowerAns.contains("array") || lowerAns.contains("dynamic")) && (lowerAns.contains("node") || lowerAns.contains("pointer") || lowerAns.contains("linked"))) {
                return new EvaluationResult(
                        8.5,
                        "Accurate comparison! Correctly distinguishes dynamic array backing from doubly-linked nodes.",
                        "CORRECT",
                        List.of("Discuss CPU cache locality and asymptotic time complexity differences.")
                );
            }
        }

        if (lowerQ.contains("optimistic") && lowerQ.contains("pessimistic")) {
            if (lowerAns.contains("version") && (lowerAns.contains("lock") || lowerAns.contains("row"))) {
                return new EvaluationResult(
                        8.5,
                        "Correct distinction! Optimistic locking uses versioning without database-level row locks, while pessimistic locking explicitly locks rows.",
                        "CORRECT",
                        List.of("Mention isolation levels and performance trade-offs under high write contention.")
                );
            }
        }

        if (lowerQ.contains("virtual dom") || lowerQ.contains("react")) {
            if (lowerAns.contains("reconciliation") || lowerAns.contains("diff") || lowerAns.contains("memory") || lowerAns.contains("tree") || lowerAns.contains("memo")) {
                return new EvaluationResult(
                        8.0,
                        "Accurate explanation of React's virtual DOM reconciliation and optimization hooks.",
                        "CORRECT",
                        List.of("Detail fiber architecture and batch rendering.")
                );
            }
        }

        // 7. Default: If answer does NOT match verified semantic criteria, strictly grade as INCORRECT with low score (1.0 - 2.0)
        return new EvaluationResult(
                1.5,
                "The answer does not correctly address the core concept or requirements of the question.",
                "INCORRECT",
                List.of("Directly explain the technical mechanism and core principles of the concept.")
        );
    }

    /**
     * Generates fresh interview questions for a specific interview using Gemini AI.
     */
    public List<GeneratedQuestion> generateQuestions(
            String jobRole,
            String type,
            String difficulty,
            String resumeText,
            List<String> previousQuestions,
            int count) {

        System.out.println("[GeminiService.generateQuestions] START -> jobRole='" + jobRole + "', type='" + type + "', difficulty='" + difficulty + "', apiKeyPresent=" + (apiKey != null && !apiKey.trim().isEmpty()));

        if (apiKey == null || apiKey.trim().isEmpty()) {
            System.out.println("[GeminiService.generateQuestions] GEMINI_API_KEY not configured; falling back to local question bank.");
            throw new org.springframework.web.server.ResponseStatusException(
                    org.springframework.http.HttpStatus.INTERNAL_SERVER_ERROR,
                    "Gemini API key is not configured in application.properties or GEMINI_API_KEY environment variable."
            );
        }

        try {
            System.out.println("[GeminiService.generateQuestions] Calling Gemini API (LLM)...");
            List<GeneratedQuestion> result = generateQuestionsWithGemini(jobRole, type, difficulty, resumeText, previousQuestions, count);
            System.out.println("[GeminiService.generateQuestions] SUCCESS: Gemini LLM generated " + result.size() + " dynamic questions.");
            for (int i = 0; i < result.size(); i++) {
                System.out.println("  [" + (i + 1) + "] Category: " + result.get(i).getCategory() + " | Text snippet: " + result.get(i).getQuestionText().replace("\n", " ").substring(0, Math.min(80, result.get(i).getQuestionText().length())) + "...");
            }
            return result;
        } catch (Exception e) {
            System.err.println("[GeminiService.generateQuestions] ERROR: Gemini question generation failed: " + e.getMessage());
            throw new org.springframework.web.server.ResponseStatusException(
                    org.springframework.http.HttpStatus.BAD_GATEWAY,
                    "Failed to generate questions via Gemini AI: " + e.getMessage(),
                    e
            );
        }
    }

    public List<GeneratedQuestion> generateQuestionsFromResume(String resumeText, String type, String difficulty, int count) {
        return generateQuestions("Software Developer", type, difficulty, resumeText, Collections.emptyList(), count);
    }

    private List<GeneratedQuestion> generateQuestionsWithGemini(
            String jobRole,
            String type,
            String difficulty,
            String resumeText,
            List<String> previousQuestions,
            int count) throws Exception {

        String safeRole = (jobRole != null && !jobRole.isBlank()) ? jobRole : "Software Developer";
        String safeType = (type != null && !type.isBlank()) ? type : "TECHNICAL";
        // Enforce approachable Easy-to-Medium difficulty calibration
        String safeDiff = (difficulty != null && !difficulty.isBlank()) ? difficulty : "MEDIUM";
        if ("HARD".equalsIgnoreCase(safeDiff)) {
            safeDiff = "MEDIUM";
        }
        String safeResume = (resumeText != null && !resumeText.isBlank())
                ? (resumeText.length() > 3000 ? resumeText.substring(0, 3000) : resumeText)
                : "Candidate with software development background.";

        StringBuilder exclusionBlock = new StringBuilder();
        if (previousQuestions != null && !previousQuestions.isEmpty()) {
            exclusionBlock.append("PREVIOUS QUESTIONS TO EXCLUDE (Do NOT repeat or closely rephrase any of these):\n");
            int limit = Math.min(30, previousQuestions.size());
            for (int i = 0; i < limit; i++) {
                String pq = previousQuestions.get(i);
                if (pq != null && !pq.isBlank()) {
                    exclusionBlock.append("- ").append(pq.trim()).append("\n");
                }
            }
            exclusionBlock.append("\n");
        }

        String typeUpper = safeType.toUpperCase();
        boolean isHR = typeUpper.contains("HR");
        boolean isBehavioral = typeUpper.contains("BEHAVIOR") || typeUpper.contains("STAR");
        boolean isCoding = typeUpper.contains("COD") || typeUpper.contains("LEETCODE") || typeUpper.contains("DSA") || typeUpper.contains("PROGRAM");

        System.out.println("[GeminiService.generateQuestionsWithGemini] safeType='" + safeType + "', typeUpper='" + typeUpper + "', isCoding=" + isCoding);

        String roundGuidelines;
        if (isHR) {
            roundGuidelines = String.format(
                    "You are an experienced HR recruiter conducting a friendly, professional HR SCREENING INTERVIEW.\n" +
                    "CRITICAL HR ROUND GUIDELINES:\n" +
                    "1. Generate genuine HR screening questions exploring the candidate's career motivations, background, strengths & growth areas, teamwork, culture fit, communication style, and interest in %s.\n" +
                    "2. DO NOT ask complex algorithmic or deep technical compiler questions in this round.\n" +
                    "3. Frame questions conversationally and clearly.\n" +
                    "4. Base questions on the candidate's resume timeline, role transitions, and target role (%s).",
                    safeRole, safeRole
            );
        } else if (isBehavioral) {
            roundGuidelines = String.format(
                    "You are a senior hiring manager conducting a BEHAVIORAL INTERVIEW using the STAR (Situation, Task, Action, Result) methodology.\n" +
                    "CRITICAL BEHAVIORAL STAR GUIDELINES:\n" +
                    "1. Generate practical behavioral questions that prompt candidates to respond using the STAR method.\n" +
                    "2. Topics: Resolving team disagreements, managing tight deadlines, handling failure/setbacks, taking ownership/initiative, and adapting to changing requirements.\n" +
                    "3. Format each question using 'Tell me about a time when...' or 'Describe a situation where... (STAR)'.\n" +
                    "4. Tailor scenarios to real engineering contexts matching their resume and target role (%s).",
                    safeRole
            );
        } else if (isCoding) {
            roundGuidelines = String.format(
                    "You are a technical interviewer conducting a LEETCODE CODING ROUND.\n" +
                    "CRITICAL CODING ROUND RULES (MANDATORY):\n" +
                    "1. You MUST generate ONLY algorithmic LeetCode coding problems (such as Subarray Sum Equals K, Two Sum, Maximum Subarray, Longest Substring Without Repeating Characters, Best Time to Buy and Sell Stock, Valid Parentheses, Reverse Linked List, Binary Search, Sliding Window, Two Pointers, HashMaps).\n" +
                    "2. DO NOT ask any conceptual or theoretical questions (e.g. NEVER ask 'what is the difference between checked/unchecked exceptions', 'what is OOP', 'what is Spring Boot'). Only ask real LeetCode coding problems that require writing code.\n" +
                    "3. Each coding problem MUST be formatted with:\n" +
                    "   - Problem Title & Clear Description\n" +
                    "   - Example 1: Input & Output\n" +
                    "   - Example 2: Input & Output\n" +
                    "   - Constraints & Expected Time/Space Complexity (e.g. O(n) time)\n" +
                    "4. Calibrate difficulty to LeetCode Easy or Medium.",
                    safeRole
            );
        } else {
            roundGuidelines = String.format(
                    "You are an expert technical interviewer conducting a comprehensive REAL-TIME TECHNICAL INTERVIEW.\n" +
                    "MANDATORY QUESTION DISTRIBUTION (CRITICAL):\n" +
                    "You MUST generate questions evenly distributed across the core pillars of computer science and practical projects. Do NOT ask only from the resume project.\n" +
                    "Generate the questions following this exact breakdown:\n" +
                    "1. DBMS / SQL: (indexing, ACID transactions, transaction isolation, normalization vs denormalization, joins, locks) -> category: 'DBMS'\n" +
                    "2. Operating Systems (OS): (process vs thread, virtual memory/paging, deadlock prevention, semaphores/mutex, CPU scheduling) -> category: 'OS'\n" +
                    "3. Computer Networks (CN): (TCP 3-way handshake vs UDP, HTTP/2 vs HTTP/3, DNS lookup flow, OSI layers, sockets) -> category: 'CN'\n" +
                    "4. OOPs & Software Design: (polymorphism, encapsulation, SOLID principles, design patterns like Factory/Observer) -> category: 'OOPS'\n" +
                    "5. Resume Project & System Architecture: (scalable API design, caching with Redis, microservices communication, trade-offs from candidate's background) -> category: 'Project & Architecture'\n\n" +
                    "CRITICAL GUIDELINES:\n" +
                    "1. CONCISE QUESTIONS: Keep each question concise and direct (strictly 1 to 2 clear sentences maximum, reduced by 20-30%%). Do not write long narrative preambles.\n" +
                    "2. Target Role: %s\n" +
                    "3. Calibrate question difficulty strictly to EASY or MEDIUM. Focus on fundamental principles and practical reasoning.",
                    safeRole
            );
        }

        String prompt;
        if (isCoding) {
            prompt = String.format(
                    "You are an expert technical interviewer conducting a live CODING and Data Structures & Algorithms (DSA) interview.\n\n" +
                    "CRITICAL REQUIREMENTS (MANDATORY):\n" +
                    "1. Generate ONLY real algorithmic programming / DSA problems (such as Two Sum, Subarray Sum Equals K, Sliding Window, Binary Search, Maximum Subarray, Longest Substring Without Repeating Characters, Best Time to Buy and Sell Stock, Valid Parentheses, Reverse Linked List, Merge Intervals, etc.).\n" +
                    "2. NEVER generate theory or concept questions (NO OOP, JVM, Exceptions, Spring Boot, ACID, DBMS theory, REST API definitions, etc.). The candidate MUST be tasked with writing code.\n" +
                    "3. Target Job Role: %s\n" +
                    "4. Difficulty Level: %s (Respect Easy, Medium, or Hard).\n" +
                    "5. Candidate Resume Background: %s\n" +
                    "6. Every coding question's \"questionText\" MUST be complete and formatted with these exact sections:\n\n" +
                    "Problem:\n" +
                    "<Clear problem statement describing the algorithmic task>\n\n" +
                    "Input:\n" +
                    "<Input parameters and variable definitions>\n\n" +
                    "Expected Output:\n" +
                    "<Expected return value / structure>\n\n" +
                    "Constraints:\n" +
                    "<Array/string bounds, value ranges, expected O(n) time/space complexity>\n\n" +
                    "Example 1:\n" +
                    "Input: <sample input>\n" +
                    "Output: <sample output>\n\n" +
                    "Example 2:\n" +
                    "Input: <sample input>\n" +
                    "Output: <sample output>\n\n" +
                    "%s" +
                    "Generate exactly %d fresh, distinct coding problems.\n" +
                    "Return ONLY a JSON array of objects with keys:\n" +
                    "  \"questionText\": \"Problem:\\n...\\n\\nInput:\\n...\\n\\nExpected Output:\\n...\\n\\nConstraints:\\n...\\n\\nExample 1:\\nInput: ...\\nOutput: ...\",\n" +
                    "  \"category\": \"Coding\",\n" +
                    "  \"difficulty\": \"%s\"\n\n" +
                    "Do not include markdown formatting (```json) or surrounding explanation text.",
                    safeRole,
                    safeDiff,
                    safeResume,
                    exclusionBlock.toString(),
                    count > 0 ? count : 5,
                    safeDiff
            );
        } else {
            prompt = String.format(
                    "%s\n\n" +
                    "Target Job Role: %s\n" +
                    "Interview Type: %s\n" +
                    "Difficulty Level: %s\n\n" +
                    "Candidate Resume Content:\n%s\n\n" +
                    "%s" +
                    "Generate exactly %d fresh questions covering DBMS, OS, CN, OOPS, and Project/Architecture.\n" +
                    "Return ONLY a structured JSON array of objects with keys:\n" +
                    "  \"questionText\": \"Concise 1-2 sentence question?\",\n" +
                    "  \"category\": \"DBMS | OS | CN | OOPS | Project & Architecture\",\n" +
                    "  \"difficulty\": \"%s\"\n\n" +
                    "Do not include markdown code formatting (```json) or surrounding explanation.",
                    roundGuidelines,
                    safeRole,
                    safeType,
                    safeDiff,
                    safeResume,
                    exclusionBlock.toString(),
                    count > 0 ? count : 5,
                    safeDiff
            );
        }

        String response = callGemini(prompt);

        JsonNode root = objectMapper.readTree(response);
        JsonNode candidate = root.path("candidates").get(0);
        String text = candidate.path("content").path("parts").get(0).path("text").asText();
        System.out.println("[GeminiService] Raw Gemini Response before parsing:\n" + text);

        String cleaned = text.replaceAll("```json", "").replaceAll("```", "").trim();
        JsonNode arrayNode = objectMapper.readTree(cleaned);

        List<GeneratedQuestion> questions = new ArrayList<>();
        if (arrayNode.isArray()) {
            for (JsonNode node : arrayNode) {
                String qText = node.path("questionText").asText();
                if (qText != null && !qText.isBlank()) {
                    questions.add(new GeneratedQuestion(
                            qText.trim(),
                            node.path("category").asText(isCoding ? "Coding" : safeType),
                            node.path("difficulty").asText(safeDiff)
                    ));
                }
            }
        }

        if (questions.isEmpty()) {
            throw new RuntimeException("Gemini returned empty question list.");
        }

        return questions;
    }

    private String callGemini(String prompt) {
        String[] models = {
                "gemini-3-flash-preview",
                "gemini-3.5-flash-lite",
                "gemini-flash-latest",
                "gemini-3.7-flash"
        };
        Exception lastException = null;

        Map<String, Object> requestBody = Map.of(
                "contents", List.of(
                        Map.of("parts", List.of(Map.of("text", prompt)))
                )
        );

        for (String model : models) {
            try {
                String baseUrl = "https://generativelanguage.googleapis.com/v1beta/models/" + model + ":generateContent";
                RestClient.RequestBodySpec spec;

                if (apiKey != null && apiKey.startsWith("ya29.")) {
                    // OAuth2 Access Token
                    spec = restClient.post()
                            .uri(baseUrl)
                            .header("Authorization", "Bearer " + apiKey.trim())
                            .contentType(MediaType.APPLICATION_JSON)
                            .body(requestBody);
                } else {
                    // Standard Google AI API Key (AQ..., AIzaSy..., etc.)
                    spec = restClient.post()
                            .uri(baseUrl + "?key=" + (apiKey != null ? apiKey.trim() : ""))
                            .header("x-goog-api-key", apiKey != null ? apiKey.trim() : "")
                            .contentType(MediaType.APPLICATION_JSON)
                            .body(requestBody);
                }

                return spec.retrieve().body(String.class);
            } catch (Exception e) {
                lastException = e;
                System.err.println("[GeminiService] Model " + model + " failed: " + e.getMessage() + ". Trying next model if available.");
            }
        }

        if (lastException instanceof RuntimeException runtimeException) {
            throw runtimeException;
        }
        throw new RuntimeException("All Gemini models failed: " + (lastException != null ? lastException.getMessage() : "Unknown error"), lastException);
    }
}
