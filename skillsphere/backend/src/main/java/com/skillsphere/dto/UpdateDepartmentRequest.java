package com.skillsphere.dto;

import jakarta.validation.constraints.Size;

public record UpdateDepartmentRequest(
        @Size(max = 100, message = "Department name cannot exceed 100 characters")
        String name,

        @Size(max = 20, message = "Department code cannot exceed 20 characters")
        String code,

        String description,
        Long headUserId
) {}
