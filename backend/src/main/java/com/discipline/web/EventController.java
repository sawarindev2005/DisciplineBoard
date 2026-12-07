package com.discipline.web;

import com.discipline.entity.AttendanceEvent;
import com.discipline.entity.Employee;
import com.discipline.entity.EventType;
import com.discipline.repo.AttendanceEventRepository;
import com.discipline.repo.EmployeeRepository;
import com.discipline.web.Dtos.*;
import jakarta.validation.Valid;
import java.time.LocalDate;
import java.time.YearMonth;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/attendance-events")
public class EventController {
    private final AttendanceEventRepository events;
    private final EmployeeRepository employees;

    public EventController(AttendanceEventRepository events, EmployeeRepository employees) {
        this.events = events;
        this.employees = employees;
    }

    private static EventResponse toDto(AttendanceEvent e) {
        return toDto(e, e.getEmployee());
    }

    /** รับ employee แยก เพราะหลัง save() ที่ไม่มี transaction ค่า employee ใน entity เป็น lazy proxy ที่อ่านไม่ได้ */
    private static EventResponse toDto(AttendanceEvent e, Employee m) {

        return new EventResponse(e.getId(), m.getId(), m.getEmployeeCode(), m.getFullName(), e.getEventDate(), e.getType(), e.getNote());
    }

    /** กรองด้วย employeeId, year, month, type (ใส่หรือไม่ใส่ก็ได้) เรียงวันที่ใหม่→เก่า */
    @GetMapping
    public PageResponse<EventResponse> list(@RequestParam(required = false) Long employeeId,
                                            @RequestParam(required = false) Integer year,
                                            @RequestParam(required = false) Integer month,
                                            @RequestParam(required = false) EventType type,
                                            @RequestParam(defaultValue = "0") int page,
                                            @RequestParam(defaultValue = "10") int size) {
        LocalDate from = LocalDate.of(1900, 1, 1);
        LocalDate to = LocalDate.of(2999, 12, 31);
        if (year != null && month != null) {
            from = LocalDate.of(year, month, 1);
            to = YearMonth.of(year, month).atEndOfMonth();
        } else if (year != null) {
            from = LocalDate.of(year, 1, 1);
            to = LocalDate.of(year, 12, 31);
        }
        var pageable = PageRequest.of(Math.max(page, 0), Math.min(Math.max(size, 1), 200),
                Sort.by(Sort.Order.desc("eventDate"), Sort.Order.desc("id")));
        return PageResponse.of(events.search(from, to, employeeId, type, pageable).map(EventController::toDto));
    }

    @PostMapping
    public ResponseEntity<EventResponse> create(@Valid @RequestBody EventRequest req) {
        Employee emp = employees.findById(req.employeeId()).orElseThrow(() -> new ResponseStatusException(HttpStatus.BAD_REQUEST, "ไม่พบพนักงาน"));
        if (events.existsByEmployeeIdAndEventDate(emp.getId(), req.eventDate())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "พนักงานคนนี้มีบันทึกในวันที่นี้แล้ว");
        }
        AttendanceEvent e = new AttendanceEvent();
        fill(e, emp, req);
        return ResponseEntity.status(HttpStatus.CREATED).body(toDto(events.save(e), emp));
    }

    @PutMapping("/{id}")
    public EventResponse update(@PathVariable Long id, @Valid @RequestBody EventRequest req) {
        AttendanceEvent e = events.findById(id).orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND));
        Employee emp = employees.findById(req.employeeId()).orElseThrow(() -> new ResponseStatusException(HttpStatus.BAD_REQUEST, "ไม่พบพนักงาน"));
        if (events.existsByEmployeeIdAndEventDateAndIdNot(emp.getId(), req.eventDate(), id)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "พนักงานคนนี้มีบันทึกในวันที่นี้แล้ว");
        }
        fill(e, emp, req);
        return toDto(events.save(e), emp);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable Long id) {
        if (!events.existsById(id)) throw new ResponseStatusException(HttpStatus.NOT_FOUND);
        events.deleteById(id);
        return ResponseEntity.noContent().build();
    }

    private void fill(AttendanceEvent e, Employee emp, EventRequest req) {
        e.setEmployee(emp);
        e.setEventDate(req.eventDate());
        e.setType(req.type());
        e.setNote(req.note() == null || req.note().isBlank() ? null : req.note().trim());
    }
}
