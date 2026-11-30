package com.skillsphere.controller;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.skillsphere.config.SecurityConfig;
import com.skillsphere.dto.AssignDepartmentHeadRequest;
import com.skillsphere.dto.DepartmentDto;
import com.skillsphere.dto.UpdateDepartmentRequest;
import com.skillsphere.repository.UserRepository;
import com.skillsphere.security.JsonErrorWriter;
import com.skillsphere.service.OrganizationService;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.test.context.support.WithMockUser;
import org.springframework.test.context.TestPropertySource;
import org.springframework.test.web.servlet.MockMvc;

import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.when;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(OrganizationController.class)
@Import({SecurityConfig.class, JsonErrorWriter.class})
@TestPropertySource(properties = {
        "app.cors.allowed-origins=http://localhost:5173"
})
class OrganizationControllerSecurityTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @MockBean
    private OrganizationService organizationService;

    @MockBean
    private UserRepository userRepository;

    @MockBean
    private UserDetailsService userDetailsService;

    @Test
    @DisplayName("PUT /api/organization/departments/{id}/head: Unauthenticated returns 401")
    void testAssignDepartmentHead_Unauthenticated_ReturnsUnauthorized() throws Exception {
        AssignDepartmentHeadRequest req = new AssignDepartmentHeadRequest(10L);
        mockMvc.perform(put("/api/organization/departments/1/head")
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(req)))
                .andExpect(status().isUnauthorized());
    }

    @Test
    @WithMockUser(username = "emp@skillsphere.com", roles = {"EMPLOYEE"})
    @DisplayName("PUT /api/organization/departments/{id}/head: EMPLOYEE role returns 403 FORBIDDEN")
    void testAssignDepartmentHead_Employee_ReturnsForbidden() throws Exception {
        AssignDepartmentHeadRequest req = new AssignDepartmentHeadRequest(10L);
        mockMvc.perform(put("/api/organization/departments/1/head")
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(req)))
                .andExpect(status().isForbidden());
    }

    @Test
    @WithMockUser(username = "mgr@skillsphere.com", roles = {"MANAGER"})
    @DisplayName("PUT /api/organization/departments/{id}/head: MANAGER role returns 403 FORBIDDEN")
    void testAssignDepartmentHead_Manager_ReturnsForbidden() throws Exception {
        AssignDepartmentHeadRequest req = new AssignDepartmentHeadRequest(10L);
        mockMvc.perform(put("/api/organization/departments/1/head")
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(req)))
                .andExpect(status().isForbidden());
    }

    @Test
    @WithMockUser(username = "head@skillsphere.com", roles = {"DEPARTMENT_HEAD"})
    @DisplayName("PUT /api/organization/departments/{id}/head: DEPARTMENT_HEAD role returns 403 FORBIDDEN (Admin only)")
    void testAssignDepartmentHead_DepartmentHead_ReturnsForbidden() throws Exception {
        AssignDepartmentHeadRequest req = new AssignDepartmentHeadRequest(10L);
        mockMvc.perform(put("/api/organization/departments/1/head")
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(req)))
                .andExpect(status().isForbidden());
    }

    @Test
    @WithMockUser(username = "admin@skillsphere.com", roles = {"ADMIN"})
    @DisplayName("PUT /api/organization/departments/{id}/head: ADMIN role successfully assigns head")
    void testAssignDepartmentHead_Admin_ReturnsOk() throws Exception {
        AssignDepartmentHeadRequest req = new AssignDepartmentHeadRequest(10L);
        DepartmentDto dto = new DepartmentDto(1L, "Engineering", "ENG", "Engineering Dept", 10L, "David Director");
        when(organizationService.assignDepartmentHead(1L, 10L)).thenReturn(dto);

        mockMvc.perform(put("/api/organization/departments/1/head")
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(req)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(1L))
                .andExpect(jsonPath("$.headUserId").value(10L))
                .andExpect(jsonPath("$.headUserName").value("David Director"));
    }

    @Test
    @WithMockUser(username = "admin@skillsphere.com", roles = {"ADMIN"})
    @DisplayName("PUT /api/organization/departments/{id}: ADMIN role successfully updates department")
    void testUpdateDepartment_Admin_ReturnsOk() throws Exception {
        UpdateDepartmentRequest req = new UpdateDepartmentRequest("Engineering Core", "ENG", "Core Systems", 10L);
        DepartmentDto dto = new DepartmentDto(1L, "Engineering Core", "ENG", "Core Systems", 10L, "David Director");
        when(organizationService.updateDepartment(eq(1L), eq("Engineering Core"), eq("ENG"), eq("Core Systems"), eq(10L))).thenReturn(dto);

        mockMvc.perform(put("/api/organization/departments/1")
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(req)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.name").value("Engineering Core"))
                .andExpect(jsonPath("$.headUserId").value(10L));
    }
}
