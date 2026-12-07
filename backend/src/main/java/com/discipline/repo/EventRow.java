package com.discipline.repo;

import com.discipline.entity.EventType;
import java.time.LocalDate;

/** ข้อมูลย่อของเหตุการณ์ ใช้คำนวณคะแนน (ไม่ต้องโหลดทั้ง entity) */
public record EventRow(Long employeeId, LocalDate eventDate, EventType type) {
}
