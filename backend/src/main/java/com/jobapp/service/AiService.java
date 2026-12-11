package com.jobapp.service;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;

/**
 * Shared AI helper service calling an HTTP LLM (Google Gemini by default) with strict JSON parsing and offline fallbacks.
 */
@Service
public class AiService {

    private final ObjectMapper objectMapper;
    private final HttpClient httpClient;
    private final String apiKey;
    private final String model;
    private final String apiUrl;

    // Reads AI provider settings from application.properties / environment variables.
    public AiService(
            ObjectMapper objectMapper,
            @Value("${app.ai.api-key:}") String apiKey,
            @Value("${app.ai.model:gemini-2.0-flash}") String model,
            @Value("${app.ai.api-url:https://generativelanguage.googleapis.com/v1beta/models}") String apiUrl
    ) {
        this.objectMapper = objectMapper;
        this.apiKey = apiKey != null ? apiKey.trim() : "";
        this.model = (model != null && !model.isBlank()) ? model.trim() : "gemini-2.0-flash";
        this.apiUrl = (apiUrl != null && !apiUrl.isBlank())
                ? apiUrl.trim()
                : "https://generativelanguage.googleapis.com/v1beta/models";
        this.httpClient = HttpClient.newBuilder()
                .connectTimeout(Duration.ofSeconds(12))
                .build();
    }

    /**
     * Simple DTO record used internally by AiService to return generated MCQ items cleanly.
     */
    public record GeneratedMcq(
            String text,
            String optionA,
            String optionB,
            String optionC,
            String optionD,
            String correctOption,
            String explanation
    ) {
    }

    /**
     * Simple DTO record representing per-answer scoring for AI Mock Interviews.
     */
    public record AnswerEvaluation(
            int score,
            String feedback,
            String idealAnswerHint
    ) {
    }

    /**
     * Simple DTO record representing final AI Mock Interview summary feedback.
     */
    public record InterviewSummary(
            int overallScore,
            List<String> strengths,
            List<String> weaknesses,
            List<String> tips
    ) {
    }

    // Generates 10 multiple-choice questions for a skill and difficulty level, falling back offline if needed.
    public List<GeneratedMcq> generateSkillQuestions(String skill, String level) {
        String cleanSkill = (skill == null || skill.isBlank()) ? "Software Engineering" : skill.trim();
        String cleanLevel = (level == null || level.isBlank()) ? "INTERMEDIATE" : level.trim().toUpperCase(Locale.ROOT);

        String prompt = "Generate exactly 10 multiple-choice technical assessment questions for skill '"
                + cleanSkill + "' at '" + cleanLevel + "' level. "
                + "Return ONLY a valid JSON array of 10 objects with exact keys: "
                + "\"text\", \"optionA\", \"optionB\", \"optionC\", \"optionD\", \"correctOption\" (must be A, B, C, or D), \"explanation\". "
                + "No markdown fences, no extra prose.";

        String rawJson = callLlmForJson(prompt);
        if (rawJson != null) {
            try {
                List<Map<String, Object>> parsed = objectMapper.readValue(rawJson, new TypeReference<>() {});
                List<GeneratedMcq> questions = new ArrayList<>();
                for (Map<String, Object> item : parsed) {
                    String text = str(item.get("text"));
                    String optA = str(item.get("optionA"));
                    String optB = str(item.get("optionB"));
                    String optC = str(item.get("optionC"));
                    String optD = str(item.get("optionD"));
                    String correct = normalizeOption(str(item.get("correctOption")));
                    String explanation = str(item.get("explanation"));
                    if (!text.isEmpty() && !optA.isEmpty() && !optB.isEmpty() && !optC.isEmpty() && !optD.isEmpty()) {
                        questions.add(new GeneratedMcq(
                                text,
                                optA,
                                optB,
                                optC,
                                optD,
                                correct,
                                explanation.isEmpty() ? "Correct option is " + correct + " based on core " + cleanSkill + " concepts." : explanation
                        ));
                    }
                }
                if (questions.size() >= 10) {
                    return questions.subList(0, 10);
                }
            } catch (Exception ignored) {
                // Fall back to deterministic offline question bank below when JSON parsing fails.
            }
        }

        return buildOfflineSkillQuestions(cleanSkill, cleanLevel);
    }

    // Generates 5 actionable resume improvement tips using LLM JSON output or rule-based analysis offline.
    public List<String> generateResumeSuggestions(
            int atsScore,
            List<String> foundKeywords,
            List<String> missingKeywords,
            List<String> missingSections
    ) {
        String prompt = "Analyze a candidate resume with ATS score " + atsScore + "/100. "
                + "Found keywords: " + foundKeywords + ". "
                + "Missing keywords: " + missingKeywords + ". "
                + "Missing sections: " + missingSections + ". "
                + "Return ONLY a valid JSON array of exactly 5 concise, actionable resume improvement strings.";

        String rawJson = callLlmForJson(prompt);
        if (rawJson != null) {
            try {
                List<String> tips = objectMapper.readValue(rawJson, new TypeReference<>() {});
                List<String> cleaned = tips.stream()
                        .filter(t -> t != null && !t.isBlank())
                        .map(String::trim)
                        .toList();
                if (cleaned.size() >= 5) {
                    return cleaned.subList(0, 5);
                }
            } catch (Exception ignored) {
                // Fall back to rule-based suggestions below.
            }
        }

        return buildOfflineResumeSuggestions(atsScore, missingKeywords, missingSections);
    }

    // Generates interview questions for a private AI mock interview session.
    public List<String> generateMockInterviewQuestions(String role, String skill, String level, int count) {
        int safeCount = Math.min(Math.max(count, 3), 10);
        String prompt = "Generate exactly " + safeCount + " technical and scenario interview questions for a '"
                + role + "' candidate focusing on '" + skill + "' at '" + level + "' difficulty. "
                + "Return ONLY a valid JSON array of " + safeCount + " question strings.";

        String rawJson = callLlmForJson(prompt);
        if (rawJson != null) {
            try {
                List<String> list = objectMapper.readValue(rawJson, new TypeReference<>() {});
                List<String> valid = list.stream()
                        .filter(q -> q != null && !q.isBlank())
                        .map(String::trim)
                        .toList();
                if (valid.size() >= safeCount) {
                    return valid.subList(0, safeCount);
                }
            } catch (Exception ignored) {
                // Fall back to offline interview prompt bank below.
            }
        }

        return buildOfflineInterviewQuestions(role, skill, level, safeCount);
    }

    // Scores a single candidate mock interview answer from 0 to 10 with short feedback and an ideal answer hint.
    public AnswerEvaluation evaluateInterviewAnswer(String role, String skill, String questionText, String answerText) {
        if (answerText == null || answerText.trim().isEmpty()) {
            return new AnswerEvaluation(
                    0,
                    "No answer was provided. Share your approach, trade-offs, and a concrete example.",
                    "Structure your answer around the core concept in " + skill + ", real production usage, and edge cases."
            );
        }

        String prompt = "You are interviewing a '" + role + "' candidate on '" + skill + "'. "
                + "Question: \"" + questionText + "\". "
                + "Candidate Answer: \"" + answerText.trim() + "\". "
                + "Return ONLY a valid JSON object with exact keys: "
                + "\"score\" (integer 0 to 10), \"feedback\" (1-2 concise sentences), \"idealAnswerHint\" (1-2 concise sentences).";

        String rawJson = callLlmForJson(prompt);
        if (rawJson != null) {
            try {
                JsonNode node = objectMapper.readTree(rawJson);
                int score = Math.min(10, Math.max(0, node.path("score").asInt(6)));
                String feedback = node.path("feedback").asText("").trim();
                String hint = node.path("idealAnswerHint").asText("").trim();
                if (!feedback.isEmpty()) {
                    return new AnswerEvaluation(
                            score,
                            feedback,
                            hint.isEmpty() ? "Include concrete examples, trade-offs, and production metrics." : hint
                    );
                }
            } catch (Exception ignored) {
                // Fall back to deterministic rubric evaluator below.
            }
        }

        return evaluateOfflineAnswer(skill, questionText, answerText);
    }

    // Summarizes overall mock interview performance into strengths, weaknesses, and improvement tips.
    public InterviewSummary summarizeInterview(
            String role,
            String skill,
            List<String> questions,
            List<String> answers,
            List<Integer> scores
    ) {
        int avgPercent = 0;
        if (!scores.isEmpty()) {
            double avgTen = scores.stream().mapToInt(Integer::intValue).average().orElse(0.0);
            avgPercent = (int) Math.round(avgTen * 10.0);
        }

        String prompt = "Summarize a mock interview for role '" + role + "' and skill '" + skill + "' "
                + "with overall score " + avgPercent + "/100 and individual question scores " + scores + ". "
                + "Return ONLY a valid JSON object with keys: "
                + "\"overallScore\" (0-100 integer), \"strengths\" (array of 3 strings), "
                + "\"weaknesses\" (array of 2 strings), \"tips\" (array of 3 strings).";

        String rawJson = callLlmForJson(prompt);
        if (rawJson != null) {
            try {
                JsonNode node = objectMapper.readTree(rawJson);
                int overall = Math.min(100, Math.max(0, node.path("overallScore").asInt(avgPercent)));
                List<String> strengths = readStringArray(node.path("strengths"));
                List<String> weaknesses = readStringArray(node.path("weaknesses"));
                List<String> tips = readStringArray(node.path("tips"));
                if (!strengths.isEmpty() && !tips.isEmpty()) {
                    return new InterviewSummary(
                            overall,
                            strengths,
                            weaknesses.isEmpty() ? List.of("Add deeper real-world edge-case analysis") : weaknesses,
                            tips
                    );
                }
            } catch (Exception ignored) {
                // Fall back to offline summary below.
            }
        }

        List<String> strengths = new ArrayList<>();
        List<String> weaknesses = new ArrayList<>();
        if (avgPercent >= 70) {
            strengths.add("Clear communication of core " + skill + " fundamentals and practical architecture.");
            strengths.add("Structured responses connecting technical decisions to real engineering outcomes.");
            strengths.add("Consistent completeness across all " + scores.size() + " interview prompts.");
            weaknesses.add("Could quantify scale, latency, or measurable impact metrics even more explicitly.");
        } else if (avgPercent >= 45) {
            strengths.add("Demonstrated foundational familiarity with " + skill + " workflows for a " + role + " role.");
            strengths.add("Attempted questions directly with relevant terminology.");
            weaknesses.add("Some answers lacked concrete implementation steps or production trade-offs.");
            weaknesses.add("Edge-case handling and failure recovery scenarios need deeper explanation.");
        } else {
            strengths.add("Completed the practice loop — a great baseline for targeted preparation.");
            weaknesses.add("Responses were too brief to demonstrate deep hands-on mastery of " + skill + ".");
            weaknesses.add("Missing concrete code/design examples and trade-off comparisons.");
        }

        List<String> tips = List.of(
                "Use the Concept -> Architecture -> Trade-off -> Real Example framework for technical questions.",
                "Mention performance, testing, and failure-handling considerations proactively in " + skill + ".",
                "Practice speaking answers aloud in 60–90 seconds so key points land crisply."
        );

        return new InterviewSummary(avgPercent, strengths, weaknesses, tips);
    }

    // Calls the configured HTTP LLM endpoint and extracts clean JSON text without markdown code fences.
    private String callLlmForJson(String prompt) {
        if (apiKey == null || apiKey.isBlank()) {
            return null;
        }

        try {
            // Support both Google Gemini REST URLs and OpenAI-compatible /chat/completions endpoints.
            boolean isOpenAiStyle = apiUrl.contains("chat/completions");
            HttpRequest request;

            if (isOpenAiStyle) {
                Map<String, Object> body = Map.of(
                        "model", model,
                        "temperature", 0.3,
                        "messages", List.of(
                                Map.of("role", "system", "content", "You respond strictly with valid JSON only. Never wrap in markdown."),
                                Map.of("role", "user", "content", prompt)
                        )
                );
                request = HttpRequest.newBuilder()
                        .uri(URI.create(apiUrl))
                        .timeout(Duration.ofSeconds(20))
                        .header("Content-Type", "application/json")
                        .header("Authorization", "Bearer " + apiKey)
                        .POST(HttpRequest.BodyPublishers.ofString(objectMapper.writeValueAsString(body)))
                        .build();
            } else {
                String base = apiUrl.endsWith("/") ? apiUrl.substring(0, apiUrl.length() - 1) : apiUrl;
                String fullUrl = base.contains(":generateContent")
                        ? base + (base.contains("?") ? "&" : "?") + "key=" + apiKey
                        : base + "/" + model + ":generateContent?key=" + apiKey;

                Map<String, Object> generationConfig = new LinkedHashMap<>();
                generationConfig.put("temperature", 0.3);
                generationConfig.put("responseMimeType", "application/json");

                Map<String, Object> body = Map.of(
                        "contents", List.of(Map.of("parts", List.of(Map.of("text", prompt)))),
                        "generationConfig", generationConfig
                );

                request = HttpRequest.newBuilder()
                        .uri(URI.create(fullUrl))
                        .timeout(Duration.ofSeconds(20))
                        .header("Content-Type", "application/json")
                        .POST(HttpRequest.BodyPublishers.ofString(objectMapper.writeValueAsString(body)))
                        .build();
            }

            HttpResponse<String> response = httpClient.send(request, HttpResponse.BodyHandlers.ofString());
            if (response.statusCode() < 200 || response.statusCode() >= 300) {
                return null;
            }

            JsonNode root = objectMapper.readTree(response.body());
            String content;
            if (isOpenAiStyle) {
                content = root.path("choices").path(0).path("message").path("content").asText("");
            } else {
                content = root.path("candidates").path(0).path("content").path("parts").path(0).path("text").asText("");
            }

            return stripMarkdownFences(content);
        } catch (Exception ex) {
            // Never crash user flows on network/LLM outage; callers fall back cleanly.
            return null;
        }
    }

    // Strips ```json ... ``` wrappers if an LLM includes markdown code fences around JSON output.
    public String stripMarkdownFences(String raw) {
        if (raw == null) {
            return null;
        }
        String trimmed = raw.trim();
        if (trimmed.startsWith("```")) {
            int firstNewline = trimmed.indexOf('\n');
            if (firstNewline != -1) {
                trimmed = trimmed.substring(firstNewline + 1);
            }
            if (trimmed.endsWith("```")) {
                trimmed = trimmed.substring(0, trimmed.length() - 3);
            }
        }
        return trimmed.trim();
    }

    // Normalizes an MCQ answer choice to "A", "B", "C", or "D".
    private String normalizeOption(String opt) {
        if (opt == null || opt.isBlank()) {
            return "A";
        }
        String upper = opt.trim().toUpperCase(Locale.ROOT);
        if (upper.startsWith("B")) return "B";
        if (upper.startsWith("C")) return "C";
        if (upper.startsWith("D")) return "D";
        return "A";
    }

    // Safely converts a nullable object to a trimmed string.
    private String str(Object value) {
        return value == null ? "" : String.valueOf(value).trim();
    }

    // Reads a JSON array node into a clean list of non-blank strings.
    private List<String> readStringArray(JsonNode arrayNode) {
        List<String> list = new ArrayList<>();
        if (arrayNode != null && arrayNode.isArray()) {
            for (JsonNode item : arrayNode) {
                String text = item.asText("").trim();
                if (!text.isEmpty()) {
                    list.add(text);
                }
            }
        }
        return list;
    }

    // Built-in offline question bank producing 10 realistic MCQs for any skill and level when AI_API_KEY is absent.
    private List<GeneratedMcq> buildOfflineSkillQuestions(String skill, String level) {
        String key = skill.toLowerCase(Locale.ROOT);
        String lvlTag = "[" + level + "] ";

        if (key.contains("java") && !key.contains("javascript")) {
            return List.of(
                    new GeneratedMcq(lvlTag + "In Java 17, what is the primary benefit of declaring a class as a 'record'?",
                            "It automatically generates immutable data carrier methods (constructor, accessors, equals, hashCode, toString)",
                            "It allows multiple class inheritance",
                            "It disables garbage collection for instances",
                            "It makes all fields mutable and synchronized",
                            "A", "Java records provide compact syntax for immutable data carriers with auto-generated canonical methods."),
                    new GeneratedMcq(lvlTag + "Which collection guarantees O(1) average time complexity for key lookups without synchronization overhead?",
                            "TreeMap", "HashMap", "Hashtable", "CopyOnWriteArrayList",
                            "B", "HashMap uses hash buckets for O(1) average lookup and avoids Hashtable's method-level synchronization."),
                    new GeneratedMcq(lvlTag + "What happens if two objects are equal according to equals(), regarding their hashCode() contract?",
                            "Their hashCode() values must be different",
                            "Their hashCode() values must be identical",
                            "hashCode() is ignored by HashSet",
                            "A NullPointerException is thrown",
                            "B", "Java's contract requires equal objects to return the same hashCode so hash-based collections locate them reliably."),
                    new GeneratedMcq(lvlTag + "Which Java Stream operation is an intermediate (lazy) operation rather than terminal?",
                            "collect()", "count()", "filter()", "forEach()",
                            "C", "filter() returns a new Stream lazily and does not execute until a terminal operation runs."),
                    new GeneratedMcq(lvlTag + "What does the 'volatile' keyword guarantee for a variable in multi-threaded Java code?",
                            "Atomicity of compound increment (i++) operations",
                            "Visibility of writes across threads and prevention of instruction reordering",
                            "Automatic database persistence",
                            "Compile-time constant inlining",
                            "B", "volatile guarantees happens-before visibility across CPU caches but does not make compound read-modify-write atomic."),
                    new GeneratedMcq(lvlTag + "Which exception type must either be caught or declared in a method's 'throws' clause?",
                            "RuntimeException", "Checked Exception (e.g., IOException)", "NullPointerException", "IllegalArgumentException",
                            "B", "Checked exceptions extending Exception (excluding RuntimeException) are enforced by the compiler."),
                    new GeneratedMcq(lvlTag + "In JVM memory management, where are object instances allocated?",
                            "Thread Stack", "Heap Memory", "Native Method Register", "Constant Bytecode Header",
                            "B", "All Java object instances live on the shared JVM Heap, while local primitives/references live on thread stacks."),
                    new GeneratedMcq(lvlTag + "What is the purpose of Optional<T> in modern Java APIs?",
                            "To replace all fields inside JPA entities",
                            "To explicitly represent a return value that may be absent without returning raw null",
                            "To serialize objects into XML",
                            "To speed up reflection calls",
                            "B", "Optional<T> communicates nullable return semantics clearly in method signatures."),
                    new GeneratedMcq(lvlTag + "Which CompletableFuture method chains an asynchronous transformation returning another CompletableFuture?",
                            "thenCompose()", "get()", "join()", "isDone()",
                            "A", "thenCompose() flattens nested CompletableFutures (similar to flatMap on Streams)."),
                    new GeneratedMcq(lvlTag + "What do sealed classes in Java 17 control?",
                            "Database connection pooling",
                            "Which specific classes or interfaces are permitted to extend or implement them",
                            "Automatic encryption of String fields",
                            "Network socket timeouts",
                            "B", "Sealed classes restrict subtype hierarchies using the 'permits' clause for exhaustive domain modeling.")
            );
        }

        if (key.contains("spring")) {
            return List.of(
                    new GeneratedMcq(lvlTag + "Which Spring stereotype annotation marks a REST controller returning JSON responses by default?",
                            "@Controller", "@RestController", "@Repository", "@ComponentScan",
                            "B", "@RestController combines @Controller and @ResponseBody so return values serialize directly to JSON."),
                    new GeneratedMcq(lvlTag + "Why is constructor injection preferred over @Autowired field injection in Spring Boot?",
                            "It supports immutable 'final' dependencies and makes unit testing without a Spring container easy",
                            "It bypasses Java type checking",
                            "It creates a new database table automatically",
                            "It disables bean validation",
                            "A", "Constructor injection ensures required dependencies are non-null and testable with plain constructors."),
                    new GeneratedMcq(lvlTag + "What does @Transactional(readOnly = true) optimize in Spring Data JPA?",
                            "Drops database indexes",
                            "Skips Hibernate dirty-checking snapshots and hints read-only optimizations to the JDBC driver",
                            "Allows unauthenticated access to endpoints",
                            "Converts SQL tables into NoSQL collections",
                            "B", "Read-only transactions avoid Hibernate entity dirty checks, reducing memory and CPU overhead."),
                    new GeneratedMcq(lvlTag + "In Spring Security with stateless JWTs, which SessionCreationPolicy should be configured?",
                            "ALWAYS", "IF_REQUIRED", "STATELESS", "NEVER_EXPIRE",
                            "C", "SessionCreationPolicy.STATELESS ensures Spring Security never creates or relies on an HttpSession."),
                    new GeneratedMcq(lvlTag + "Which annotation triggers Jakarta Bean Validation on an incoming @RequestBody DTO?",
                            "@Valid", "@Lazy", "@Value", "@Async",
                            "A", "@Valid instructs Spring MVC to validate constraints like @NotBlank and @Email before invoking the controller."),
                    new GeneratedMcq(lvlTag + "How do you centralize exception-to-JSON mapping across all Spring Boot controllers?",
                            "@RestControllerAdvice with @ExceptionHandler methods",
                            "@Scheduled cron tasks",
                            "@EntityListeners on JPA models",
                            "Static main() try/catch blocks",
                            "A", "@RestControllerAdvice intercepts exceptions globally and returns structured JSON ResponseEntity bodies."),
                    new GeneratedMcq(lvlTag + "What problem causes the N+1 query issue in JPA/Hibernate?",
                            "Using BCrypt password hashing",
                            "Fetching a list of N parent entities and lazily querying a child association inside a loop",
                            "Defining primary keys as Long",
                            "Setting server.port=8080",
                            "B", "Lazy associations accessed per row trigger N extra SELECT statements unless fetched via JOIN FETCH or EntityGraph."),
                    new GeneratedMcq(lvlTag + "What is the default scope of a Spring @Service bean?",
                            "Prototype", "Request", "Singleton", "Session",
                            "C", "Spring beans default to Singleton scope — one shared instance per ApplicationContext."),
                    new GeneratedMcq(lvlTag + "Which HTTP status code best indicates a duplicate resource conflict (such as applying twice to the same job)?",
                            "200 OK", "401 Unauthorized", "409 Conflict", "502 Bad Gateway",
                            "C", "HTTP 409 Conflict indicates the request conflicts with current resource state (unique constraint)."),
                    new GeneratedMcq(lvlTag + "How does Spring Boot allow overriding application.properties values in production containers?",
                            "Via environment variables (e.g., ${DB_URL:default})",
                            "Only by recompiling Java source files",
                            "By editing browser localStorage",
                            "Spring Boot forbids runtime overrides",
                            "A", "Property placeholders like ${ENV_VAR:defaultValue} bind OS/container environment variables seamlessly.")
            );
        }

        if (key.contains("react") || key.contains("javascript") || key.contains("typescript") || key.contains("tailwind")) {
            return List.of(
                    new GeneratedMcq(lvlTag + "In React 18, why must every item in a rendered array have a stable 'key' prop?",
                            "To style list items with CSS",
                            "So React's reconciliation algorithm accurately tracks element identity across re-renders",
                            "To encrypt props in localStorage",
                            "To enable Axios interceptors",
                            "B", "Stable keys prevent unnecessary DOM teardown and preserve component state when lists change."),
                    new GeneratedMcq(lvlTag + "What happens when you pass an empty dependency array [] to useEffect?",
                            "The effect runs on every keystroke",
                            "The effect runs once after initial mount (and cleans up on unmount)",
                            "The component never renders",
                            "React throws a syntax error",
                            "B", "An empty dependency array tells React the effect does not depend on changing props or state."),
                    new GeneratedMcq(lvlTag + "How should you update React state when the next value depends on the previous state?",
                            "Mutate the state object directly without setter",
                            "Pass an updater function like setCount(prev => prev + 1)",
                            "Reload the browser window",
                            "Assign to window.state",
                            "B", "Functional updates guarantee you work with the latest queued state during batched renders."),
                    new GeneratedMcq(lvlTag + "What is the purpose of returning a cleanup function from useEffect?",
                            "To clear timers, event listeners, or WebSocket subscriptions before unmount or re-run",
                            "To delete backend database rows",
                            "To compile Tailwind classes",
                            "To minify bundle chunks",
                            "A", "Cleanup functions prevent memory leaks and duplicate listeners."),
                    new GeneratedMcq(lvlTag + "In React Router v6, which hook programmatically navigates to a new route?",
                            "useHistory()", "useNavigate()", "useParams()", "useMemo()",
                            "B", "React Router v6 replaced v5's useHistory() with useNavigate()."),
                    new GeneratedMcq(lvlTag + "What problem does React Context (createContext + useContext) solve?",
                            " Prop-drilling shared data (like auth user or theme) through many intermediate components",
                            "SQL query optimization",
                            "PDF text extraction",
                            "CORS header signing",
                            "A", "Context shares cross-cutting state cleanly across the component tree."),
                    new GeneratedMcq(lvlTag + "When using Axios, where is a JWT Bearer token typically attached centrally for all API calls?",
                            "Inside every CSS file",
                            "In an axios.interceptors.request.use(...) handler",
                            "Inside index.html <title>",
                            "In postcss.config.js",
                            "B", "Request interceptors attach Authorization headers consistently across all endpoints."),
                    new GeneratedMcq(lvlTag + "How does Tailwind CSS dark mode work when configured with darkMode: 'class'?",
                            "dark:* utilities activate whenever an ancestor element (like <html>) has the 'dark' class",
                            "It requires a separate CSS stylesheet download on click",
                            "It only works at midnight system time",
                            "It disables responsive breakpoints",
                            "A", "Class-strategy dark mode gives users an explicit toggle persisted in localStorage."),
                    new GeneratedMcq(lvlTag + "What does useMemo() optimize in a React component?",
                            "Network bandwidth",
                            "Memoizing an expensive derived calculation until its dependencies change",
                            "HTML semantic accessibility tags",
                            "JWT token expiration time",
                            "B", "useMemo avoids recomputing expensive filters or aggregations on unrelated re-renders."),
                    new GeneratedMcq(lvlTag + "Why should async data fetches in useEffect guard against unmounted state updates or abort stale requests?",
                            "To prevent race conditions when route parameters change rapidly",
                            "Because Promises cannot return JSON",
                            "To enable dark mode",
                            "React forbids async functions anywhere",
                            "A", "An active flag or AbortController prevents an older slower response from overwriting newer data.")
            );
        }

        // Universal high-craft technical engineering bank tailored dynamically to any skill name (SQL, Docker, Python, AWS, etc.).
        return List.of(
                new GeneratedMcq(lvlTag + "When designing production workflows with " + skill + ", which practice best improves maintainability?",
                        "Modular separation of concerns with clear interfaces and automated tests",
                        "Hardcoding credentials and environment URLs inside source files",
                        "Putting all logic into a single 5,000-line file",
                        "Skipping input validation to save CPU cycles",
                        "A", "Clean modular boundaries and automated tests make " + skill + " codebases safe to evolve."),
                new GeneratedMcq(lvlTag + "Which strategy is most effective when troubleshooting a performance bottleneck in " + skill + "?",
                        "Measure and profile real latency/resource hotspots before optimizing",
                        "Randomly rewrite unrelated modules without metrics",
                        "Disable error logging in production",
                        "Increase sleep delays between calls",
                        "A", "Profiling and observability pinpoint the actual bottleneck in " + skill + " workloads."),
                new GeneratedMcq(lvlTag + "How should sensitive secrets and API credentials used alongside " + skill + " be managed?",
                        "Injected via environment variables or a secret manager, never committed to Git",
                        "Stored in plain-text public README files",
                        "Hardcoded in client-side bundles",
                        "Sent in URL query parameters on public links",
                        "A", "Externalized secrets prevent accidental credential leaks across environments."),
                new GeneratedMcq(lvlTag + "In a collaborative team using " + skill + ", what ensures changes do not break existing behavior?",
                        "Continuous integration running automated regression and integration tests",
                        "Deploying directly to production without review",
                        "Deleting failing assertions",
                        "Avoiding version control branches",
                        "A", "Automated CI checks verify backward compatibility on every change."),
                new GeneratedMcq(lvlTag + "What is the primary goal of indexing and caching in data-intensive " + skill + " systems?",
                        "Reducing redundant full-scan work and lowering read latency",
                        "Increasing disk usage without speed benefits",
                        "Bypassing authentication checks",
                        "Preventing JSON serialization",
                        "A", "Indexes and caches reduce lookup complexity and protect downstream data stores."),
                new GeneratedMcq(lvlTag + "When an external dependency fails during a " + skill + " operation, what represents resilient error handling?",
                        "Timeouts, structured error responses, and graceful fallback behavior",
                        "Swallowing exceptions silently and returning corrupted data",
                        "Exposing raw internal stack traces to end users",
                        "Blocking the main thread indefinitely",
                        "A", "Bounded timeouts and clean fallbacks prevent cascading failures."),
                new GeneratedMcq(lvlTag + "Why is idempotency important in distributed workflows involving " + skill + "?",
                        "So retrying a request safely produces the same state without duplicate side effects",
                        "To double database write volume",
                        "To disable HTTPS encryption",
                        "To force manual restarts",
                        "A", "Idempotent operations make network retries safe and predictable."),
                new GeneratedMcq(lvlTag + "Which validation rule best protects boundaries in a " + skill + " application?",
                        "Validate and sanitize all untrusted inputs on the server side",
                        "Trust client-side UI checks exclusively",
                        "Allow arbitrary file path traversal strings",
                        "Concatenate raw user input into queries",
                        "A", "Server-side validation is mandatory because client checks can always be bypassed."),
                new GeneratedMcq(lvlTag + "What metrics best reflect operational health of a " + skill + " service in production?",
                        "Latency percentiles (p95/p99), error rate, throughput, and resource saturation",
                        "Number of code comments per file",
                        "Font family used in documentation",
                        "Local developer screen resolution",
                        "A", "The four golden signals provide actionable visibility into user-facing reliability."),
                new GeneratedMcq(lvlTag + "When upgrading or extending an existing " + skill + " module, how do you preserve backward compatibility?",
                        "Add optional/defaulted fields and new endpoints without breaking existing contracts",
                        "Rename existing public APIs without notice",
                        "Drop existing database columns immediately",
                        "Require all clients to clear data daily",
                        "A", "Additive schema and API evolution keeps existing consumers working smoothly.")
        );
    }

    // Rule-based fallback returning 5 tailored resume improvement tips when offline.
    private List<String> buildOfflineResumeSuggestions(
            int atsScore,
            List<String> missingKeywords,
            List<String> missingSections
    ) {
        List<String> tips = new ArrayList<>();

        if (!missingKeywords.isEmpty()) {
            List<String> sample = missingKeywords.subList(0, Math.min(4, missingKeywords.size()));
            tips.add("Weave missing target keywords (" + String.join(", ", sample)
                    + ") naturally into your Experience and Projects bullet points.");
        } else {
            tips.add("Great keyword coverage! Pair each technical skill with the business outcome or scale achieved.");
        }

        if (!missingSections.isEmpty()) {
            tips.add("Add clear section headings for: " + String.join(", ", missingSections)
                    + " so ATS parsers index your background accurately.");
        } else {
            tips.add("Keep your standard ATS section headings (Summary, Skills, Experience, Projects, Education) clean and scannable.");
        }

        tips.add("Quantify impact in bullet points using metrics (e.g., 'Reduced API latency by 38%', 'Handled 10k+ daily requests').");
        tips.add("Start every experience bullet with a strong action verb (Designed, Architected, Automated, Optimized, Shipped).");

        if (atsScore < 75) {
            tips.add("Add a concise 2–3 line Professional Summary at the top aligning your core stack and years of experience to the target role.");
        } else {
            tips.add("Include direct links to live GitHub repositories or deployed projects demonstrating your core stack in production.");
        }

        return tips.subList(0, 5);
    }

    // Offline interview question generator tailored to role, skill, and level.
    private List<String> buildOfflineInterviewQuestions(String role, String skill, String level, int count) {
        List<String> pool = List.of(
                "Walk me through a production feature or project where you used " + skill + " as a " + role + ". What architectural choices did you make?",
                "At a " + level + " level, what are the most common performance bottlenecks or pitfalls in " + skill + ", and how do you diagnose them?",
                "How do you structure error handling, validation, and testing when building reliable " + skill + " modules?",
                "Describe a tricky bug or production edge case you encountered involving " + skill + ". How did you isolate the root cause?",
                "If traffic or data volume grew 10x tomorrow, how would you evolve your " + skill + " design to stay fast and maintainable?",
                "What security best practices do you enforce when developing " + skill + " features for user-facing applications?",
                "How do you balance delivery speed with code readability and technical debt when working with " + skill + "?",
                "Compare two approaches or patterns in " + skill + " you have used recently — when would you choose one over the other?",
                "How do you collaborate with teammates during code reviews on " + skill + " pull requests?",
                "What observability signals or logs do you add to verify a new " + skill + " release works properly in production?"
        );
        return pool.subList(0, Math.min(count, pool.size()));
    }

    // Rule-based rubric evaluator scoring answers 0..10 based on depth, structure, technical reasoning, and examples.
    private AnswerEvaluation evaluateOfflineAnswer(String skill, String questionText, String answerText) {
        String trimmed = answerText.trim();
        String lower = trimmed.toLowerCase(Locale.ROOT);
        int wordCount = trimmed.split("\\s+").length;

        int score = 2;
        if (wordCount >= 15) score += 2;
        if (wordCount >= 35) score += 2;
        if (wordCount >= 60) score += 1;

        // Bonus for mentioning the target skill or concrete architectural/engineering reasoning keywords.
        if (lower.contains(skill.toLowerCase(Locale.ROOT))) score += 1;
        if (lower.contains("example") || lower.contains("because") || lower.contains("trade")
                || lower.contains("latency") || lower.contains("test") || lower.contains("scale")
                || lower.contains("production") || lower.contains("error") || lower.contains("index")) {
            score += 2;
        }
        score = Math.min(10, Math.max(1, score));

        String feedback;
        if (score >= 8) {
            feedback = "Strong, well-structured answer! You connected core " + skill + " principles with practical engineering reasoning.";
        } else if (score >= 5) {
            feedback = "Solid foundation. Adding a concrete production example and quantifiable metric would elevate this to a 9+/10.";
        } else {
            feedback = "Your response is too brief. Expand on how it works under the hood, trade-offs considered, and a real example.";
        }

        String hint = "Explain the core mechanism in " + skill
                + ", mention one key trade-off or failure case, and anchor it with a measurable real-world outcome.";

        return new AnswerEvaluation(score, feedback, hint);
    }
}
