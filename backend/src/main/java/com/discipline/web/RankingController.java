package com.discipline.web;

import com.discipline.repo.EmployeeRepository;
import com.discipline.security.AuthPrincipal;
import com.discipline.service.RankingService;
import com.discipline.web.Dtos.*;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api")
public class RankingController {
    private final RankingService ranking;
    private final EmployeeRepository employees;

    public RankingController(RankingService ranking, EmployeeRepository employees) {
        this.ranking = ranking;
        this.employees = employees;
    }

    /** แปลง period=MONTH|YEAR, year, month → คำนวณอันดับ (month เป็น null เมื่อรายปี) */
    private List<RankingEntry> compute(String period, int year, Integer month) {
        if ("YEAR".equalsIgnoreCase(period)) return ranking.rank(year, null);
        if (!"MONTH".equalsIgnoreCase(period) || month == null || month < 1 || month > 12) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "period/month ไม่ถูกต้อง");
        }
        return ranking.rank(year, month);
    }

    /** อันดับเต็ม (ผู้ดูแล) */
    @GetMapping("/rankings")
    public List<RankingEntry> rankings(@RequestParam String period, @RequestParam int year,
                                       @RequestParam(required = false) Integer month) {
        return compute(period, year, month);
    }

    /** 10 อันดับแรก (พนักงาน) — มีเฉพาะชื่อ+คะแนน ไม่ส่งรหัส/แผนก/จำนวนขาดลาสายของคนอื่น */
    @GetMapping("/rankings/top10")
    public List<TopEntry> top10(@AuthenticationPrincipal AuthPrincipal me, @RequestParam String period,
                                @RequestParam int year, @RequestParam(required = false) Integer month) {
        String myCode = employees.findById(me.id()).orElseThrow().getEmployeeCode();
        return compute(period, year, month).stream().limit(10)
                .map(r -> new TopEntry(r.rank(), r.fullName(), r.score(), r.employeeCode().equals(myCode)))
                .toList();
    }

    /** คะแนน/อันดับ/จำนวนขาดลาสายของตัวเอง */
    @GetMapping("/me/score")
    public MyScore myScore(@AuthenticationPrincipal AuthPrincipal me, @RequestParam String period,
                           @RequestParam int year, @RequestParam(required = false) Integer month) {
        String myCode = employees.findById(me.id()).orElseThrow().getEmployeeCode();
        return compute(period, year, month).stream()
                .filter(r -> r.employeeCode().equals(myCode)).findFirst()
                .map(r -> new MyScore(r.score(), r.rank(), r.absentCount(), r.leaveCount(), r.lateCount()))
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND));
    }
}
