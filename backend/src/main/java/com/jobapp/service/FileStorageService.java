package com.jobapp.service;

import com.jobapp.dto.ResumeUploadResponse;
import com.jobapp.exception.ApiException;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.Resource;
import org.springframework.core.io.UrlResource;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.net.MalformedURLException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.nio.file.StandardCopyOption;
import java.util.List;
import java.util.UUID;

/**
 * Validates, stores, and retrieves uploaded candidate resume documents on the local filesystem.
 */
@Service
public class FileStorageService {

    private static final long MAX_FILE_BYTES = 10L * 1024 * 1024; // 10 MB
    private static final List<String> ALLOWED_EXTENSIONS = List.of(".pdf", ".doc", ".docx");

    private final Path uploadDirectory;

    // Initializes and creates the resume upload directory configured in application.properties.
    public FileStorageService(@Value("${app.upload.dir:uploads/resumes}") String uploadDir) {
        this.uploadDirectory = Paths.get(uploadDir).toAbsolutePath().normalize();
        try {
            Files.createDirectories(this.uploadDirectory);
        } catch (IOException ex) {
            throw new ApiException(HttpStatus.INTERNAL_SERVER_ERROR, "Could not initialize resume upload folder");
        }
    }

    // Validates file type and size, saves the document to disk, and returns its download URL and display name.
    public ResumeUploadResponse storeResume(MultipartFile file) {
        if (file == null || file.isEmpty()) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Please select a resume document to upload");
        }

        if (file.getSize() > MAX_FILE_BYTES) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Resume file size must be 10 MB or smaller");
        }

        String rawOriginalName = file.getOriginalFilename() != null ? file.getOriginalFilename() : "resume.pdf";
        // Strip any folder path prefixes and unsafe characters from the uploaded filename.
        String cleanOriginalName = Paths.get(rawOriginalName).getFileName().toString()
                .replaceAll("[^a-zA-Z0-9._-]", "_");

        String lowerName = cleanOriginalName.toLowerCase();
        boolean allowed = ALLOWED_EXTENSIONS.stream().anyMatch(lowerName::endsWith);
        if (!allowed) {
            throw new ApiException(
                    HttpStatus.BAD_REQUEST,
                    "Only PDF, DOC, and DOCX resume documents are allowed"
            );
        }

        // Prefix with a short UUID so two candidates uploading "Resume.pdf" never overwrite each other.
        String storedFileName = UUID.randomUUID().toString().substring(0, 8) + "_" + cleanOriginalName;
        Path targetLocation = this.uploadDirectory.resolve(storedFileName).normalize();

        // Guard against path traversal outside the upload directory.
        if (!targetLocation.startsWith(this.uploadDirectory)) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Invalid resume file name");
        }

        try {
            Files.copy(file.getInputStream(), targetLocation, StandardCopyOption.REPLACE_EXISTING);
        } catch (IOException ex) {
            throw new ApiException(HttpStatus.INTERNAL_SERVER_ERROR, "Failed to store uploaded resume file");
        }

        String downloadPath = "/api/files/resumes/" + storedFileName;
        return new ResumeUploadResponse(downloadPath, cleanOriginalName, file.getSize());
    }

    // Loads a stored resume file from disk as a Spring Resource for viewing or downloading.
    public Resource loadResumeAsResource(String storedFileName) {
        try {
            Path filePath = this.uploadDirectory.resolve(storedFileName).normalize();
            if (!filePath.startsWith(this.uploadDirectory)) {
                throw new ApiException(HttpStatus.BAD_REQUEST, "Invalid file path");
            }

            Resource resource = new UrlResource(filePath.toUri());
            if (!resource.exists() || !resource.isReadable()) {
                throw new ApiException(HttpStatus.NOT_FOUND, "Resume document not found");
            }
            return resource;
        } catch (MalformedURLException ex) {
            throw new ApiException(HttpStatus.NOT_FOUND, "Resume document not found");
        }
    }

    // Writes a starter demo PDF file to disk if missing so seeded demo accounts have a real downloadable resume.
    public String ensureDemoPdfExists(String fileName, String candidateName) {
        try {
            Path target = this.uploadDirectory.resolve(fileName).normalize();
            if (!Files.exists(target)) {
                byte[] minimalPdf = buildMinimalValidPdf(candidateName);
                Files.write(target, minimalPdf);
            }
            return "/api/files/resumes/" + fileName;
        } catch (IOException ex) {
            return null;
        }
    }

    // Generates a tiny standards-compliant single-page PDF byte array for seeded demo data.
    private byte[] buildMinimalValidPdf(String candidateName) {
        String text = "Jobmora Candidate Resume - " + candidateName + " (Java 17, Spring Boot 3, React 18, MySQL)";
        String pdf = "%PDF-1.4\n"
                + "1 0 obj << /Type /Catalog /Pages 2 0 R >> endobj\n"
                + "2 0 obj << /Type /Pages /Kids [3 0 R] /Count 1 >> endobj\n"
                + "3 0 obj << /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >> endobj\n"
                + "4 0 obj << /Length " + (text.length() + 35) + " >> stream\n"
                + "BT /F1 14 Tf 50 720 Td (" + text + ") Tj ET\n"
                + "endstream endobj\n"
                + "5 0 obj << /Type /Font /Subtype /Type1 /BaseFont /Helvetica >> endobj\n"
                + "xref\n0 6\n0000000000 65535 f \n"
                + "0000000009 00000 n \n0000000058 00000 n \n0000000115 00000 n \n"
                + "0000000241 00000 n \n0000000370 00000 n \n"
                + "trailer << /Size 6 /Root 1 0 R >>\nstartxref\n440\n%%EOF";
        return pdf.getBytes(java.nio.charset.StandardCharsets.US_ASCII);
    }
}
