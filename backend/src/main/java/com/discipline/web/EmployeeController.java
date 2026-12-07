package com.discipline.web;

import com.discipline.entity.Employee;
import com.discipline.repo.EmployeeRepository;
import com.discipline.web.Dtos.*;
import jakarta.validation.Valid;
import java.security.SecureRandom;
import java.util.List;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api")
public class EmployeeController {
    private static final String PASSWORD_CHARS = "abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    private final SecureRandom random = new SecureRandom();

    private final EmployeeRepository employees;
    private final PasswordEncoder encoder;

    public EmployeeController(EmployeeRepository employees, PasswordEncoder encoder) {
        this.employees = employees;
        this.encoder = encoder;
    }

    private static EmployeeResponse toDto(Employee e) {
        return new EmployeeResponse(e.getId(), e.getEmployeeCode(), e.getFullName(), e.getDepartment(), e.isActive());
    }

    private Employee find(Long id) {
        return employees.findById(id).orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND));
    }

    @GetMapping("/employees")
    public PageResponse<EmployeeResponse> list(@RequestParam(defaultValue = "") String search,
                                               @RequestParam(defaultValue = "") String department,
                                               @RequestParam(defaultValue = "false") boolean includeInactive,
                                               @RequestParam(defaultValue = "0") int page,
                                               @RequestParam(defaultValue = "10") int size) {
        var pageable = PageRequest.of(Math.max(page, 0), Math.min(Math.max(size, 1), 500), Sort.by("employeeCode"));
        return PageResponse.of(employees.search(search.trim(), department.trim(), includeInactive, pageable).map(EmployeeController::toDto));
    }

    /** เพิ่มพนักงาน: รหัสซ้ำ → 409, รหัสผ่านเริ่มต้น = รหัสพนักงาน และบังคับเปลี่ยนตอน login ครั้งแรก */
    @PostMapping("/employees")
    public ResponseEntity<EmployeeResponse> create(@Valid @RequestBody CreateEmployeeRequest req) {
        String code = req.employeeCode().trim();
        if (employees.existsByEmployeeCode(code)) throw new ResponseStatusException(HttpStatus.CONFLICT, "รหัสพนักงานซ้ำ");
        Employee e = new Employee();
        e.setEmployeeCode(code);
        e.setFullName(req.fullName().trim());
        e.setDepartment(req.department().trim());
        e.setActive(req.active() == null || req.active());
        e.setPasswordHash(encoder.encode(code));
        e.setMustChangePassword(true);
        return ResponseEntity.status(HttpStatus.CREATED).body(toDto(employees.save(e)));
    }

    /** แก้ไข (แก้รหัสพนักงานไม่ได้) ใช้เปิดใช้งานกลับได้ด้วย active = true */
    @PutMapping("/employees/{id}")
    public EmployeeResponse update(@PathVariable Long id, @Valid @RequestBody UpdateEmployeeRequest req) {
        Employee e = find(id);
        e.setFullName(req.fullName().trim());
        e.setDepartment(req.department().trim());
        if (req.active() != null) e.setActive(req.active());
        return toDto(employees.save(e));
    }

    /** "ปิดใช้งาน" = ตั้ง active=false เท่านั้น ไม่ลบข้อมูลจริง ประวัติขาด ลา สายยังอยู่ */
    @DeleteMapping("/employees/{id}")
    public ResponseEntity<Void> deactivate(@PathVariable Long id) {
        Employee e = find(id);
        e.setActive(false);
        employees.save(e);
        return ResponseEntity.noContent().build();
    }

    /** รีเซ็ตรหัสผ่านเป็นรหัสชั่วคราวแบบสุ่ม แล้วบังคับเปลี่ยนตอน login */
    @PostMapping("/employees/{id}/reset-password")
    public ResetPasswordResponse resetPassword(@PathVariable Long id) {
        Employee e = find(id);
        StringBuilder sb = new StringBuilder();
        for (int i = 0; i < 10; i++) sb.append(PASSWORD_CHARS.charAt(random.nextInt(PASSWORD_CHARS.length())));
        e.setPasswordHash(encoder.encode(sb.toString()));
        e.setMustChangePassword(true);
        employees.save(e);
        return new ResetPasswordResponse(sb.toString());
    }

    @GetMapping("/departments")
    public List<String> departments() {
        return employees.findDepartments();
    }
}
