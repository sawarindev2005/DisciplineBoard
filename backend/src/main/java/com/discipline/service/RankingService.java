package com.discipline.service;

import com.discipline.entity.Employee;
import com.discipline.entity.EventType;
import com.discipline.entity.ScoreRules;
import com.discipline.repo.AttendanceEventRepository;
import com.discipline.repo.EmployeeRepository;
import com.discipline.repo.EventRow;
import com.discipline.repo.ScoreRulesRepository;
import com.discipline.web.Dtos.RankingEntry;
import java.time.LocalDate;
import java.time.YearMonth;
import java.util.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * คำนวณคะแนนและอันดับ "สดทุกครั้งที่เรียก" (ไม่เก็บคะแนนไว้ในฐานข้อมูล)
 * จึงแก้ score-rules แล้วคะแนนย้อนหลังเปลี่ยนตามทันที
 */
@Service
public class RankingService {
    public static final int FULL_SCORE = 100;

    private final EmployeeRepository employees;
    private final AttendanceEventRepository events;
    private final ScoreRulesRepository rulesRepo;

    public RankingService(EmployeeRepository employees, AttendanceEventRepository events, ScoreRulesRepository rulesRepo) {
        this.employees = employees;
        this.events = events;
        this.rulesRepo = rulesRepo;
    }

    /** month = null → รายปี (เฉลี่ยคะแนน 12 เดือน), มีค่า → รายเดือน */
    @Transactional(readOnly = true)
    public List<RankingEntry> rank(int year, Integer month) {
        ScoreRules rules = rulesRepo.findById(ScoreRules.ID).orElseThrow();
        LocalDate from = month == null ? LocalDate.of(year, 1, 1) : LocalDate.of(year, month, 1);
        LocalDate to = month == null ? LocalDate.of(year, 12, 31) : YearMonth.of(year, month).atEndOfMonth();

        // จัดกลุ่มเหตุการณ์ตามพนักงาน
        Map<Long, List<EventRow>> byEmployee = new HashMap<>();
        for (EventRow r : events.findRows(from, to)) {
            byEmployee.computeIfAbsent(r.employeeId(), k -> new ArrayList<>()).add(r);
        }

        // คำนวณคะแนนของพนักงานที่ใช้งานอยู่ทุกคน
        List<Row> rows = new ArrayList<>();
        for (Employee e : employees.findByActiveTrue()) {
            List<EventRow> list = byEmployee.getOrDefault(e.getId(), List.of());
            int[] counts = new int[3]; // ขาด, ลา, สาย
            for (EventRow r : list) counts[r.type().ordinal()]++;
            double score = month == null ? yearScore(list, rules) : monthScore(list, rules);
            rows.add(new Row(e, round2(score), counts));
        }

        // เรียงคะแนนมาก→น้อย (เท่ากันเรียงตามชื่อ) แล้วให้อันดับ: คะแนนเท่ากันได้อันดับเท่ากัน (1,1,3)
        rows.sort(Comparator.comparingDouble((Row r) -> -r.score).thenComparing(r -> r.emp.getFullName()));
        List<RankingEntry> result = new ArrayList<>();
        int rank = 0;
        for (int i = 0; i < rows.size(); i++) {
            Row r = rows.get(i);
            if (i == 0 || r.score != rows.get(i - 1).score) rank = i + 1;
            result.add(new RankingEntry(rank, r.emp.getEmployeeCode(), r.emp.getFullName(), r.emp.getDepartment(),
                    r.score, r.counts[EventType.ABSENT.ordinal()], r.counts[EventType.LEAVE.ordinal()],
                    r.counts[EventType.LATE.ordinal()]));
        }
        return result;
    }

    private static double monthScore(List<EventRow> list, ScoreRules rules) {
        double score = FULL_SCORE;
        for (EventRow r : list) score -= rules.deductionOf(r.type());
        return score;
    }

    /** คะแนนปี = เฉลี่ยคะแนนรายเดือนของ 12 เดือน (เดือนที่ไม่มีเหตุการณ์ได้ 100) */
    private static double yearScore(List<EventRow> list, ScoreRules rules) {
        double[] perMonth = new double[12];
        Arrays.fill(perMonth, FULL_SCORE);
        for (EventRow r : list) perMonth[r.eventDate().getMonthValue() - 1] -= rules.deductionOf(r.type());
        return Arrays.stream(perMonth).average().orElse(FULL_SCORE);
    }

    private static double round2(double v) {
        return Math.round(v * 100.0) / 100.0;
    }

    private record Row(Employee emp, double score, int[] counts) {}
}
