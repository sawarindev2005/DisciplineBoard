package com.discipline.entity;

import jakarta.persistence.*;
import java.time.LocalDate;

/** เหตุการณ์ขาด/ลา/สาย 1 รายการ (พนักงาน 1 คนมีได้ 1 รายการต่อวัน) */
@Entity
@Table(name = "attendance_events")
public class AttendanceEvent {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "employee_id")
    private Employee employee;

    @Column(name = "event_date", nullable = false)
    private LocalDate eventDate; // ค.ศ.

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private EventType type;

    private String note;

    public Long getId() { return id; }
    public Employee getEmployee() { return employee; }
    public void setEmployee(Employee employee) { this.employee = employee; }
    public LocalDate getEventDate() { return eventDate; }
    public void setEventDate(LocalDate eventDate) { this.eventDate = eventDate; }
    public EventType getType() { return type; }
    public void setType(EventType type) { this.type = type; }
    public String getNote() { return note; }
    public void setNote(String note) { this.note = note; }
}
