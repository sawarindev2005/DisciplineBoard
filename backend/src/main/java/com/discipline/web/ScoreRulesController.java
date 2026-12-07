package com.discipline.web;

import com.discipline.entity.ScoreRules;
import com.discipline.repo.ScoreRulesRepository;
import com.discipline.web.Dtos.ScoreRulesDto;
import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/score-rules")
public class ScoreRulesController {
    private final ScoreRulesRepository repo;

    public ScoreRulesController(ScoreRulesRepository repo) {
        this.repo = repo;
    }

    private static ScoreRulesDto toDto(ScoreRules r) {
        return new ScoreRulesDto(r.getAbsentDeduction(), r.getLeaveDeduction(), r.getLateDeduction());
    }

    @GetMapping
    public ScoreRulesDto get() {
        return toDto(repo.findById(ScoreRules.ID).orElseThrow());
    }

    /** ค่าติดลบ → 400 (ตรวจด้วย @Min(0) ใน Dtos) */
    @PutMapping
    public ScoreRulesDto update(@Valid @RequestBody ScoreRulesDto body) {
        ScoreRules r = repo.findById(ScoreRules.ID).orElseThrow();
        r.setAbsentDeduction(body.absentDeduction());
        r.setLeaveDeduction(body.leaveDeduction());
        r.setLateDeduction(body.lateDeduction());
        return toDto(repo.save(r));
    }
}
