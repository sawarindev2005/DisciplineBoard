package com.discipline.entity;

import jakarta.persistence.*;

/** ค่าที่หักต่อครั้ง (มีแถวเดียว id = 1) */
@Entity
@Table(name = "score_rules")
public class ScoreRules {
    public static final int ID = 1;

    @Id
    private Integer id = ID;

    @Column(name = "absent_deduction", nullable = false)
    private int absentDeduction;

    @Column(name = "leave_deduction", nullable = false)
    private int leaveDeduction;

    @Column(name = "late_deduction", nullable = false)
    private int lateDeduction;

    public int getAbsentDeduction() { return absentDeduction; }
    public void setAbsentDeduction(int v) { this.absentDeduction = v; }
    public int getLeaveDeduction() { return leaveDeduction; }
    public void setLeaveDeduction(int v) { this.leaveDeduction = v; }
    public int getLateDeduction() { return lateDeduction; }
    public void setLateDeduction(int v) { this.lateDeduction = v; }

    /** คะแนนที่หักสำหรับเหตุการณ์ประเภทนั้น */
    public int deductionOf(EventType type) {
        return switch (type) {
            case ABSENT -> absentDeduction;
            case LEAVE -> leaveDeduction;
            case LATE -> lateDeduction;
        };
    }
}
