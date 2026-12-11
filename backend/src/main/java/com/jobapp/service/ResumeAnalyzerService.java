package com.jobapp.service;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.jobapp.dto.ResumeAnalysisResponse;
import com.jobapp.entity.Job;
import com.jobapp.entity.ResumeAnalysis;
import com.jobapp.entity.User;
import com.jobapp.exception.ApiException;
import com.jobapp.repository.JobRepository;
import com.jobapp.repository.ResumeAnalysisRepository;
import com.jobapp.repository.UserRepository;
import org.apache.pdfbox.Loader;
import org.apache.pdfbox.pdmodel.PDDocument;
import org.apache.pdfbox.text.PDFTextStripper;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.UUID;

/**
 * Extracts text from uploaded PDF resumes with Apache PDFBox, computes ATS scores, checks sections, and saves history.
 */
@Service
public class ResumeAnalyzerService {

    private static final long MAX_PDF_BYTES = 5L * 1024 * 1024; // 5 MB limit for Resume Analyzer

    private final ResumeAnalysisRepository resumeAnalysisRepository;
    private final UserRepository userRepository;
    private final JobRepository jobRepository;
    private final UserService userService;
    private final AiService aiService;
    private final ObjectMapper objectMapper;
    private final Path resumeUploadDir;

    // Initializes PDF storage directory (reusing app.upload.dir so /api/files/resumes/* serves uploaded PDFs seamlessly).
    public ResumeAnalyzerService(
            ResumeAnalysisRepository resumeAnalysisRepository,
            UserRepository userRepository,
            JobRepository jobRepository,
            UserService userService,
            AiService aiService,
            ObjectMapper objectMapper,
            @Value("${app.upload.dir:uploads/resumes}") String uploadDir
    ) {
        this.resumeAnalysisRepository = resumeAnalysisRepository;
        this.userRepository = userRepository;
        this.jobRepository = jobRepository;
        this.userService = userService;
        this.aiService = aiService;
        this.objectMapper = objectMapper;
        this.resumeUploadDir = Paths.get(uploadDir).toAbsolutePath().normalize();
        try {
            Files.createDirectories(this.resumeUploadDir);
        } catch (IOException ex) {
            throw new ApiException(HttpStatus.INTERNAL_SERVER_ERROR, "Could not create resume storage folder");
        }
    }

    // Validates PDF file type/size, extracts text via PDFBox, calculates ATS score, updates user.resumeUrl, and stores report.
    @Transactional
    public ResumeAnalysisResponse analyzeResume(MultipartFile file, Long jobId, String seekerEmail) {
        if (file == null || file.isEmpty()) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Please upload a PDF resume file to analyze");
        }
        if (file.getSize() > MAX_PDF_BYTES) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Resume PDF must be 5 MB or smaller");
        }

        String originalName = file.getOriginalFilename() != null ? file.getOriginalFilename() : "resume.pdf";
        String cleanOriginalName = Paths.get(originalName).getFileName().toString()
                .replaceAll("[^a-zA-Z0-9._-]", "_");

        String contentType = file.getContentType() != null ? file.getContentType().toLowerCase(Locale.ROOT) : "";
        if (!cleanOriginalName.toLowerCase(Locale.ROOT).endsWith(".pdf") && !contentType.contains("pdf")) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Only PDF files (.pdf) are supported by the ATS Resume Analyzer");
        }

        byte[] pdfBytes;
        try {
            pdfBytes = file.getBytes();
        } catch (IOException ex) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Could not read uploaded PDF file");
        }

        // Verify %PDF magic header so renamed non-PDF files are safely rejected.
        String header = new String(pdfBytes, 0, Math.min(pdfBytes.length, 8), StandardCharsets.US_ASCII);
        if (!header.contains("%PDF")) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Invalid PDF file header. Please upload a valid PDF document.");
        }

        // Save in ./uploads/resumes with a strict UUID filename so files are never executable and never collide.
        String storedFileName = UUID.randomUUID() + ".pdf";
        Path destination = this.resumeUploadDir.resolve(storedFileName).normalize();
        if (!destination.startsWith(this.resumeUploadDir)) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Invalid file path");
        }
        try {
            Files.write(destination, pdfBytes);
        } catch (IOException ex) {
            throw new ApiException(HttpStatus.INTERNAL_SERVER_ERROR, "Failed to store uploaded PDF resume");
        }

        String downloadUrl = "/api/files/resumes/" + storedFileName;

        User seeker = userService.getUserEntityByEmail(seekerEmail);
        seeker.setResumeUrl(downloadUrl);
        seeker.setResumeFileName(cleanOriginalName);
        userRepository.save(seeker);

        // Extract text from the PDF using Apache PDFBox 3.x Loader.loadPDF.
        String extractedText = extractTextWithPdfBox(pdfBytes);
        String lowerText = extractedText.toLowerCase(Locale.ROOT);

        // Determine target keywords: from target Job if jobId passed, else from seeker's profile skills.
        String targetJobTitle = null;
        List<String> targetKeywords;
        if (jobId != null) {
            Job targetJob = jobRepository.findById(jobId)
                    .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Target job not found"));
            targetJobTitle = targetJob.getTitle();
            targetKeywords = parseKeywords(targetJob.getSkills());
        } else {
            targetKeywords = parseKeywords(seeker.getSkills());
        }

        if (targetKeywords.isEmpty()) {
            targetKeywords = List.of("Java", "Spring Boot", "React", "SQL", "REST API", "Git");
        }

        List<String> foundKeywords = new ArrayList<>();
        List<String> missingKeywords = new ArrayList<>();
        for (String kw : targetKeywords) {
            if (lowerText.contains(kw.toLowerCase(Locale.ROOT))) {
                foundKeywords.add(kw);
            } else {
                missingKeywords.add(kw);
            }
        }

        // Check standard ATS resume sections (Contact, Summary, Skills, Experience, Education, Projects).
        Map<String, Boolean> sections = new LinkedHashMap<>();
        sections.put("Contact", lowerText.contains("@") || lowerText.matches("(?s).*\\b\\d{10}\\b.*") || lowerText.contains("phone") || lowerText.contains("linkedin"));
        sections.put("Summary", lowerText.contains("summary") || lowerText.contains("objective") || lowerText.contains("profile") || lowerText.contains("about"));
        sections.put("Skills", lowerText.contains("skill") || lowerText.contains("technologies") || lowerText.contains("tech stack"));
        sections.put("Experience", lowerText.contains("experience") || lowerText.contains("employment") || lowerText.contains("work history") || lowerText.contains("intern"));
        sections.put("Education", lowerText.contains("education") || lowerText.contains("university") || lowerText.contains("bachelor") || lowerText.contains("b.tech") || lowerText.contains("degree"));
        sections.put("Projects", lowerText.contains("project") || lowerText.contains("portfolio") || lowerText.contains("github"));

        List<String> missingSections = sections.entrySet().stream()
                .filter(e -> !Boolean.TRUE.equals(e.getValue()))
                .map(Map.Entry::getKey)
                .toList();

        // Compute ATS score (0-100): 55 pts keyword match + 35 pts sections + 10 pts content depth.
        double keywordRatio = targetKeywords.isEmpty() ? 1.0 : (double) foundKeywords.size() / targetKeywords.size();
        long presentSections = sections.values().stream().filter(Boolean.TRUE::equals).count();
        double sectionRatio = presentSections / 6.0;
        int wordCount = extractedText.trim().isEmpty() ? 0 : extractedText.trim().split("\\s+").length;
        int depthBonus = wordCount >= 120 ? 10 : (wordCount >= 40 ? 6 : 3);

        int atsScore = Math.min(100, Math.max(0,
                (int) Math.round(keywordRatio * 55.0 + sectionRatio * 35.0 + depthBonus)));

        List<String> suggestions = aiService.generateResumeSuggestions(
                atsScore,
                foundKeywords,
                missingKeywords,
                missingSections
        );

        Map<String, Object> storedPayload = new LinkedHashMap<>();
        storedPayload.put("targetJobTitle", targetJobTitle);
        storedPayload.put("foundKeywords", foundKeywords);
        storedPayload.put("missingKeywords", missingKeywords);
        storedPayload.put("sections", sections);
        storedPayload.put("suggestions", suggestions);

        ResumeAnalysis entity = new ResumeAnalysis();
        entity.setUser(seeker);
        entity.setFileName(cleanOriginalName);
        entity.setResumeUrl(downloadUrl);
        entity.setTargetJobId(jobId);
        entity.setAtsScore(atsScore);
        try {
            entity.setResultJson(objectMapper.writeValueAsString(storedPayload));
        } catch (Exception ex) {
            entity.setResultJson("{}");
        }

        ResumeAnalysis saved = resumeAnalysisRepository.save(entity);
        return toResponse(saved);
    }

    // Returns past ATS resume analysis reports for the logged-in job seeker, newest first.
    @Transactional(readOnly = true)
    public List<ResumeAnalysisResponse> getMyHistory(String seekerEmail) {
        User seeker = userService.getUserEntityByEmail(seekerEmail);
        return resumeAnalysisRepository.findByUserIdOrderByCreatedAtDesc(seeker.getId())
                .stream()
                .map(this::toResponse)
                .toList();
    }

    // Extracts plain text from PDF bytes using Apache PDFBox, with a safe ASCII fallback for minimal PDFs.
    private String extractTextWithPdfBox(byte[] pdfBytes) {
        try (PDDocument document = Loader.loadPDF(pdfBytes)) {
            PDFTextStripper stripper = new PDFTextStripper();
            String stripped = stripper.getText(document);
            if (stripped != null && !stripped.isBlank()) {
                return stripped;
            }
        } catch (Exception ignored) {
            // Fall through to raw printable text extraction if a lightweight synthetic PDF omits xref tables.
        }
        return new String(pdfBytes, StandardCharsets.ISO_8859_1)
                .replaceAll("[^\\x20-\\x7E\\r\\n]", " ");
    }

    // Splits comma-separated skill keywords into a deduplicated list while preserving display casing.
    private List<String> parseKeywords(String csv) {
        if (csv == null || csv.isBlank()) {
            return List.of();
        }
        Set<String> seen = new LinkedHashSet<>();
        List<String> list = new ArrayList<>();
        for (String item : csv.split(",")) {
            String trimmed = item.trim();
            if (!trimmed.isEmpty() && seen.add(trimmed.toLowerCase(Locale.ROOT))) {
                list.add(trimmed);
            }
        }
        return list;
    }

    // Hydrates a ResumeAnalysis entity and its JSON payload into a ResumeAnalysisResponse DTO.
    @SuppressWarnings("unchecked")
    private ResumeAnalysisResponse toResponse(ResumeAnalysis analysis) {
        String targetJobTitle = null;
        List<String> foundKeywords = List.of();
        List<String> missingKeywords = List.of();
        Map<String, Boolean> sections = Map.of();
        List<String> suggestions = List.of();

        try {
            Map<String, Object> parsed = objectMapper.readValue(analysis.getResultJson(), new TypeReference<>() {});
            targetJobTitle = (String) parsed.get("targetJobTitle");
            if (parsed.get("foundKeywords") instanceof List<?> f) {
                foundKeywords = f.stream().map(String::valueOf).toList();
            }
            if (parsed.get("missingKeywords") instanceof List<?> m) {
                missingKeywords = m.stream().map(String::valueOf).toList();
            }
            if (parsed.get("sections") instanceof Map<?, ?> s) {
                Map<String, Boolean> secMap = new LinkedHashMap<>();
                for (Map.Entry<?, ?> entry : s.entrySet()) {
                    secMap.put(String.valueOf(entry.getKey()), Boolean.TRUE.equals(entry.getValue()));
                }
                sections = secMap;
            }
            if (parsed.get("suggestions") instanceof List<?> sg) {
                suggestions = sg.stream().map(String::valueOf).toList();
            }
        } catch (Exception ignored) {
            // Leave empty defaults if legacy JSON is malformed.
        }

        return new ResumeAnalysisResponse(
                analysis.getId(),
                analysis.getFileName(),
                analysis.getResumeUrl(),
                analysis.getTargetJobId(),
                targetJobTitle,
                analysis.getAtsScore(),
                foundKeywords,
                missingKeywords,
                sections,
                suggestions,
                analysis.getCreatedAt()
        );
    }
}
