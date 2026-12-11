package com.futaneagro.controller;

import com.futaneagro.entity.User;
import com.futaneagro.repository.UserRepository;
import com.futaneagro.service.AuditService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.time.OffsetDateTime;
import java.time.ZoneOffset;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

/**
 * User administration lifecycle policy endpoints (Part 3):
 * approval, same-day leaver disablement, and monthly access review export.
 */
@RestController
@RequestMapping("/api/admin/users")
@PreAuthorize("hasRole('SUPER_ADMIN')")
public class UserLifecycleController {

    private final UserRepository userRepo;
    private final AuditService auditService;

    public UserLifecycleController(UserRepository userRepo, AuditService auditService) {
        this.userRepo = userRepo;
        this.auditService = auditService;
    }

    @PostMapping("/{username}/approve")
    public ResponseEntity<?> approveUser(@PathVariable String username, Authentication auth) {
        String actor = auth != null ? auth.getName() : "SUPER_ADMIN";
        User user = userRepo.findByUsernameIgnoreCase(username).orElse(null);
        if (user == null) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(Map.of("message", "User not found"));
        }
        if (actor.equalsIgnoreCase(user.getUsername())) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(Map.of("message", "Cannot disable your own active Super Admin account"));
        }
        user.setStatus("ACTIVE");
        user.setApprovedBy(actor);
        user.setApprovedAt(OffsetDateTime.now(ZoneOffset.UTC));
        userRepo.save(user);
        auditService.log("USER_APPROVED", "User", actor, "Approved user " + user.getUsername() + " role=" + user.getRole());
        return ResponseEntity.ok(Map.of("username", user.getUsername(), "status", user.getStatus(), "approvedBy", actor));
    }

    @PostMapping("/{username}/disable")
    public ResponseEntity<?> disableUser(@PathVariable String username, Authentication auth) {
        String actor = auth != null ? auth.getName() : "SUPER_ADMIN";
        User user = userRepo.findByUsernameIgnoreCase(username).orElse(null);
        if (user == null) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(Map.of("message", "User not found"));
        }
        if (actor.equalsIgnoreCase(user.getUsername())) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(Map.of("message", "Cannot disable your own active Super Admin account"));
        }
        user.setStatus("DISABLED");
        user.setAccountLocked(true);
        userRepo.save(user);
        auditService.log("USER_DISABLED", "User", actor, "Disabled user " + user.getUsername());
        return ResponseEntity.ok(Map.of("username", user.getUsername(), "status", "DISABLED"));
    }

    @GetMapping("/access-export")
    public ResponseEntity<?> exportAccessMatrix(Authentication auth) {
        String actor = auth != null ? auth.getName() : "SUPER_ADMIN";
        OffsetDateTime cutoff = OffsetDateTime.now(ZoneOffset.UTC).minusDays(90);
        List<Map<String, Object>> rows = userRepo.findAll().stream().map(u -> {
            Map<String, Object> row = new LinkedHashMap<>();
            row.put("username", u.getUsername());
            row.put("name", u.getName());
            row.put("role", u.getRole());
            row.put("status", u.getStatus() != null ? u.getStatus() : "ACTIVE");
            row.put("mfaEnabled", u.getMfaEnabled());
            row.put("approvedBy", u.getApprovedBy());
            row.put("lastLoginAt", u.getLastLoginAt());
            row.put("inactive90Days", u.getLastLoginAt() == null || u.getLastLoginAt().isBefore(cutoff));
            return row;
        }).collect(Collectors.toList());
        auditService.log("ACCESS_MATRIX_EXPORTED", "User", actor, "Exported monthly access review (" + rows.size() + " accounts)");
        return ResponseEntity.ok(Map.of("generatedAt", OffsetDateTime.now(ZoneOffset.UTC).toString(), "accounts", rows));
    }
}
