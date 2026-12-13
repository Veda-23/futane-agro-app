package com.futaneagro.controller;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.security.test.context.support.WithMockUser;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("lite")
class AdminRbacSecurityTest {

    @Autowired
    private MockMvc mockMvc;

    @Test
    @WithMockUser(username = "viewer1", roles = {"VIEWER"})
    void nonAdminViewer_callingAdminEndpoints_shouldReturn403() throws Exception {
        mockMvc.perform(get("/api/admin/users")).andExpect(status().isForbidden());
        mockMvc.perform(get("/api/admin/teams")).andExpect(status().isForbidden());
        mockMvc.perform(get("/api/admin/api-keys")).andExpect(status().isForbidden());
        mockMvc.perform(get("/api/admin/system-health")).andExpect(status().isForbidden());
        mockMvc.perform(get("/api/admin/governance/backup/export")).andExpect(status().isForbidden());
        mockMvc.perform(post("/api/admin/branding")
                .contentType(MediaType.APPLICATION_JSON)
                .content("{}")).andExpect(status().isForbidden());
        mockMvc.perform(post("/api/admin/features/sales/toggle")).andExpect(status().isForbidden());
        mockMvc.perform(post("/api/admin/cache/flush")).andExpect(status().isForbidden());
    }

    @Test
    @WithMockUser(username = "operator1", roles = {"OPERATOR"})
    void nonAdminOperator_callingAdminEndpoints_shouldReturn403() throws Exception {
        mockMvc.perform(get("/api/admin/users")).andExpect(status().isForbidden());
        mockMvc.perform(post("/api/admin/users/invite")
                .contentType(MediaType.APPLICATION_JSON)
                .content("{}")).andExpect(status().isForbidden());
        mockMvc.perform(post("/api/admin/sessions/force-logout-all")).andExpect(status().isForbidden());
        mockMvc.perform(post("/api/settings/restore")
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"filename\":\"test.sql\"}")).andExpect(status().isForbidden());
    }

    @Test
    @WithMockUser(username = "admin1", roles = {"ADMIN"})
    void roleAdmin_callingSuperAdminEndpoints_shouldReturn403() throws Exception {
        mockMvc.perform(get("/api/admin/users")).andExpect(status().isForbidden());
        mockMvc.perform(get("/api/admin/permissions")).andExpect(status().isForbidden());
    }
}
