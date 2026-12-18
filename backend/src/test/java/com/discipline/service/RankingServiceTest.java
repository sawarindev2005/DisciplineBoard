package com.discipline.service;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;

import com.discipline.entity.Employee;
import com.discipline.entity.EventType;
import com.discipline.entity.ScoreRules;
import com.discipline.repo.AttendanceEventRepository;
import com.discipline.repo.EmployeeRepository;
import com.discipline.repo.EventRow;
import com.discipline.repo.ScoreRulesRepository;
import com.discipline.web.Dtos.RankingEntry;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.test.util.ReflectionTestUtils;

/**
 * Unit test ของ RankingService "ล้วนๆ" — ไม่เปิด Spring ไม่ใช้ฐานข้อมูล
 * repository ทั้งหมดเป็นของปลอม (Mockito) เราจึงกำหนดพนักงานและเหตุการณ์เองได้ทุกตัวเลข
 * ผลที่คาดคำนวณจากกติกาในหัว (ขาด −5, ลา −1, สาย −10) ไม่ได้ copy มาจากโค้ด
 */
@ExtendWith(MockitoExtension.class)
class RankingServiceTest {
    @Mock EmployeeRepository employees;
    @Mock AttendanceEventRepository events;
    @Mock ScoreRulesRepository rulesRepo;

    RankingService service;

    @BeforeEach
    void setUp() {
        service = new RankingService(employees, events, rulesRepo);
        ScoreRules rules = new ScoreRules();
        rules.setAbsentDeduction(5);
        rules.setLeaveDeduction(1);
        rules.setLateDeduction(10);
        when(rulesRepo.findById(ScoreRules.ID)).thenReturn(Optional.of(rules));
    }

    private static Employee emp(long id, String name) {
        Employee e = new Employee();
        ReflectionTestUtils.setField(e, "id", id); // id ปกติถูกสร้างโดยฐานข้อมูล
        e.setEmployeeCode("EMP" + id);
        e.setFullName(name);
        e.setDepartment("ไอที");
        return e;
    }

    private static EventRow ev(long empId, int month, int day, EventType type) {
        return new EventRow(empId, LocalDate.of(2026, month, day), type);
    }

    /** กำหนดว่า "ในฐานข้อมูล" มีพนักงาน (ที่ active) และเหตุการณ์อะไรบ้าง */
    private void given(List<Employee> emps, List<EventRow> rows) {
        when(employees.findByActiveTrue()).thenReturn(emps);
        when(events.findRows(any(), any())).thenReturn(rows);
    }

    private static RankingEntry of(List<RankingEntry> list, String code) {
        return list.stream().filter(r -> r.employeeCode().equals(code)).findFirst().orElseThrow();
    }

    @Test
    @DisplayName("ไม่มีเหตุการณ์ = 100 คะแนน")
    void noEventsFullScore() {
        given(List.of(emp(1, "ก")), List.of());
        List<RankingEntry> r = service.rank(2026, 12);
        assertEquals(100.0, r.get(0).score());
        assertEquals(1, r.get(0).rank());
    }

    @Test
    @DisplayName("รายเดือน: ขาด 1 ลา 2 สาย 1 = 100−5−2−10 = 83")
    void monthScore() {
        given(List.of(emp(1, "ก")), List.of(
                ev(1, 12, 1, EventType.ABSENT), ev(1, 12, 2, EventType.LEAVE),
                ev(1, 12, 3, EventType.LEAVE), ev(1, 12, 4, EventType.LATE)));
        RankingEntry e = service.rank(2026, 12).get(0);
        assertEquals(83.0, e.score());
        assertEquals(1, e.absentCount());
        assertEquals(2, e.leaveCount());
        assertEquals(1, e.lateCount());
    }

    @Test
    @DisplayName("คะแนนเท่ากันได้อันดับเท่ากัน แล้วข้ามเลข (1, 1, 3)")
    void tiesShareRankThenSkip() {
        given(List.of(emp(1, "ก"), emp(2, "ข"), emp(3, "ค")), List.of(
                ev(3, 12, 1, EventType.LEAVE))); // ค = 99, ก/ข = 100
        List<RankingEntry> r = service.rank(2026, 12);
        assertEquals(1, of(r, "EMP1").rank());
        assertEquals(1, of(r, "EMP2").rank());
        assertEquals(3, of(r, "EMP3").rank());
    }

    @Test
    @DisplayName("เรียงคะแนนมาก→น้อย; คะแนนเท่ากันเรียงตามชื่อ")
    void orderedByScoreThenName() {
        given(List.of(emp(1, "ง"), emp(2, "ก"), emp(3, "ข")), List.of(
                ev(1, 12, 1, EventType.LATE))); // ง = 90
        List<RankingEntry> r = service.rank(2026, 12);
        assertEquals(List.of("ก", "ข", "ง"), r.stream().map(RankingEntry::fullName).toList());
    }

    @Test
    @DisplayName("รายปี = เฉลี่ยคะแนนรายเดือน 12 เดือน (เดือนที่ไม่มีเหตุการณ์ = 100)")
    void yearIsAverage() {
        // ม.ค. สาย (90) + ก.พ. สาย (90) → (90+90+100×10)/12 = 98.33
        given(List.of(emp(1, "ก")), List.of(ev(1, 1, 5, EventType.LATE), ev(1, 2, 5, EventType.LATE)));
        RankingEntry e = service.rank(2026, null).get(0);
        assertEquals(98.33, e.score(), 0.0001);
        assertEquals(2, e.lateCount()); // จำนวนครั้งรวมทั้งปี
    }

    @Test
    @DisplayName("รายปี: หักหลายครั้งในเดือนเดียวนับรวมเป็นของเดือนนั้น")
    void yearDeductionPerMonth() {
        // ม.ค. ขาด 2 ครั้ง = 90 → (90 + 100×11)/12 = 99.1666… → 99.17
        given(List.of(emp(1, "ก")), List.of(ev(1, 1, 5, EventType.ABSENT), ev(1, 1, 6, EventType.ABSENT)));
        assertEquals(99.17, service.rank(2026, null).get(0).score(), 0.0001);
    }

    @Test
    @DisplayName("ปัดคะแนนเป็นทศนิยม 2 ตำแหน่ง")
    void roundedToTwoDecimals() {
        given(List.of(emp(1, "ก")), List.of(ev(1, 3, 1, EventType.LATE))); // 100 − 10/12 = 99.1666…
        assertEquals(99.17, service.rank(2026, null).get(0).score());
    }

    @Test
    @DisplayName("เหตุการณ์ของพนักงานคนอื่นไม่ปนกัน")
    void eventsAreSeparatedPerEmployee() {
        given(List.of(emp(1, "ก"), emp(2, "ข")), List.of(ev(1, 12, 1, EventType.ABSENT)));
        List<RankingEntry> r = service.rank(2026, 12);
        assertEquals(95.0, of(r, "EMP1").score());
        assertEquals(100.0, of(r, "EMP2").score());
        assertEquals(0, of(r, "EMP2").absentCount());
    }

    @Test
    @DisplayName("ไม่มีพนักงานที่ใช้งานอยู่ → รายการว่าง")
    void noActiveEmployees() {
        given(List.of(), List.of());
        assertTrue(service.rank(2026, 12).isEmpty());
    }
}
