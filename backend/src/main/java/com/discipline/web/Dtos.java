package com.discipline.web;

import com.discipline.entity.EventType;
import jakarta.validation.constraints.*;
import java.time.LocalDate;
import java.util.List;
import org.springframework.data.domain.Page;

/** รูปแบบ JSON ของ request/response ทั้งหมด (ตรงกับ backend/README.md) */
public final class Dtos {
    private Dtos() {}

    // ----- Auth -----
    public record EmployeeLoginRequest(@NotBlank String employeeCode, @NotBlank String password) {}
    public record AdminLoginRequest(@NotBlank String username, @NotBlank String password) {}
    public record LoginResponse(String token, String role, String fullName, String employeeCode,
                                String username, boolean mustChangePassword) {}
    public record ChangePasswordRequest(@NotBlank String oldPassword, @NotBlank @Size(min = 8) String newPassword) {}

    // ----- อันดับ -----
    public record MyScore(double score, int rank, int absentCount, int leaveCount, int lateCount) {}
    public record TopEntry(int rank, String fullName, double score, boolean me) {}
    public record RankingEntry(int rank, String employeeCode, String fullName, String department,
                               double score, int absentCount, int leaveCount, int lateCount) {}

    // ----- พนักงาน -----
    public record EmployeeResponse(Long id, String employeeCode, String fullName, String department, boolean active) {}
    public record CreateEmployeeRequest(@NotBlank @Size(max = 20) String employeeCode,
                                        @NotBlank @Size(max = 150) String fullName,
                                        @NotBlank @Size(max = 100) String department,
                                        Boolean active) {}
    public record UpdateEmployeeRequest(@NotBlank @Size(max = 150) String fullName,
                                        @NotBlank @Size(max = 100) String department,
                                        Boolean active) {}
    public record ResetPasswordResponse(String temporaryPassword) {}

    // ----- เหตุการณ์ -----
    public record EventResponse(Long id, Long employeeId, String employeeCode, String employeeName,
                                LocalDate eventDate, EventType type, String note) {}
    public record EventRequest(@NotNull Long employeeId, @NotNull LocalDate eventDate,
                               @NotNull EventType type, @Size(max = 255) String note) {}

    // ----- คะแนนที่หัก -----
    public record ScoreRulesDto(@Min(0) int absentDeduction, @Min(0) int leaveDeduction, @Min(0) int lateDeduction) {}

    /** รูปแบบแบ่งหน้าเหมือน Spring Page (ทำเองเพื่อให้ JSON คงที่) */
    public record PageResponse<T>(List<T> content, long totalElements, int totalPages, int number) {
        public static <T> PageResponse<T> of(Page<T> p) {
            return new PageResponse<>(p.getContent(), p.getTotalElements(), p.getTotalPages(), p.getNumber());
        }
    }
}
