package com.jobapp.controller;

import com.jobapp.dto.SkillCertificateResponse;
import com.jobapp.service.SkillTestService;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

/**
 * Jobmora REST endpoints for viewing earned HackerRank-style Skill Certificates and publicly verifying them by code.
 */
@RestController
@RequestMapping("/api/certificates")
public class CertificateController {

    private final SkillTestService skillTestService;

    // Wires SkillTestService into this certificate controller.
    public CertificateController(SkillTestService skillTestService) {
        this.skillTestService = skillTestService;
    }

    // Lists all 100%-score Verified Skill Certificates earned by the logged-in Job Seeker.
    @GetMapping("/me")
    public ResponseEntity<List<SkillCertificateResponse>> listMyCertificates(Authentication auth) {
        return ResponseEntity.ok(skillTestService.getMyCertificates(auth.getName()));
    }

    // Publicly verifies and returns certificate details for a shareable certificateCode.
    @GetMapping("/verify/{code}")
    public ResponseEntity<SkillCertificateResponse> verifyCertificate(@PathVariable String code) {
        return ResponseEntity.ok(skillTestService.verifyCertificateByCode(code));
    }
}
