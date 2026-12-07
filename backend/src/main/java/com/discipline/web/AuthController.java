package com.discipline.web;

import com.discipline.entity.AdminUser;
import com.discipline.entity.Employee;
import com.discipline.repo.AdminUserRepository;
import com.discipline.repo.EmployeeRepository;
import com.discipline.security.AuthPrincipal;
import com.discipline.security.JwtService;
import com.discipline.web.Dtos.*;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/auth")
public class AuthController {
    private final EmployeeRepository employees;
    private final AdminUserRepository admins;
    private final PasswordEncoder encoder;
    private final JwtService jwt;

    public AuthController(EmployeeRepository employees, AdminUserRepository admins, PasswordEncoder encoder, JwtService jwt) {
        this.employees = employees;
        this.admins = admins;
        this.encoder = encoder;
        this.jwt = jwt;
    }

    /** login พนักงาน: ผิดทุกกรณี (ไม่พบรหัส / รหัสผ่านผิด / ปิดใช้งาน) ตอบ 401 เหมือนกันหมด */
    @PostMapping("/login")
    public LoginResponse login(@Valid @RequestBody EmployeeLoginRequest req) {
        Employee e = employees.findByEmployeeCode(req.employeeCode().trim())
                .filter(Employee::isActive)
                .filter(x -> encoder.matches(req.password(), x.getPasswordHash()))
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED));
        String token = jwt.create(new AuthPrincipal("EMPLOYEE", e.getId()));
        return new LoginResponse(token, "EMPLOYEE", e.getFullName(), e.getEmployeeCode(), null, e.isMustChangePassword());
    }

    @PostMapping("/admin/login")
    public LoginResponse adminLogin(@Valid @RequestBody AdminLoginRequest req) {
        AdminUser a = admins.findByUsername(req.username().trim())
                .filter(x -> encoder.matches(req.password(), x.getPasswordHash()))
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED));
        String token = jwt.create(new AuthPrincipal("ADMIN", a.getId()));
        return new LoginResponse(token, "ADMIN", a.getFullName(), null, a.getUsername(), false);
    }

    /** เปลี่ยนรหัสผ่านของตัวเอง (ทั้งพนักงานและผู้ดูแล) รหัสเดิมผิด → 400 */
    @PostMapping("/change-password")
    public ResponseEntity<Void> changePassword(@AuthenticationPrincipal AuthPrincipal me,
                                               @Valid @RequestBody ChangePasswordRequest req) {
        if ("ADMIN".equals(me.role())) {
            AdminUser a = admins.findById(me.id()).orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED));
            checkOldPassword(req.oldPassword(), a.getPasswordHash());
            a.setPasswordHash(encoder.encode(req.newPassword()));
            admins.save(a);
        } else {
            Employee e = employees.findById(me.id()).orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED));
            checkOldPassword(req.oldPassword(), e.getPasswordHash());
            e.setPasswordHash(encoder.encode(req.newPassword()));
            e.setMustChangePassword(false);
            employees.save(e);
        }
        return ResponseEntity.noContent().build();
    }

    private void checkOldPassword(String raw, String hash) {
        if (!encoder.matches(raw, hash)) throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "รหัสผ่านเดิมไม่ถูกต้อง");
    }
}
