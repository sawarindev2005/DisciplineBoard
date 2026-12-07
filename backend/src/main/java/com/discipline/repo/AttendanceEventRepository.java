package com.discipline.repo;

import com.discipline.entity.AttendanceEvent;
import com.discipline.entity.EventType;
import java.time.LocalDate;
import java.util.List;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface AttendanceEventRepository extends JpaRepository<AttendanceEvent, Long> {

    boolean existsByEmployeeIdAndEventDate(Long employeeId, LocalDate eventDate);

    /** ซ้ำวันกับ "รายการอื่น" (ใช้ตอนแก้ไข) */
    boolean existsByEmployeeIdAndEventDateAndIdNot(Long employeeId, LocalDate eventDate, Long id);

    @Query(value = """
        select e from AttendanceEvent e join fetch e.employee
        where e.eventDate between :from and :to
          and (:employeeId is null or e.employee.id = :employeeId)
          and (:type is null or e.type = :type)
        """,
        countQuery = """
        select count(e) from AttendanceEvent e
        where e.eventDate between :from and :to
          and (:employeeId is null or e.employee.id = :employeeId)
          and (:type is null or e.type = :type)
        """)
    Page<AttendanceEvent> search(@Param("from") LocalDate from, @Param("to") LocalDate to,
                                 @Param("employeeId") Long employeeId, @Param("type") EventType type,
                                 Pageable pageable);

    @Query("""
        select new com.discipline.repo.EventRow(e.employee.id, e.eventDate, e.type)
        from AttendanceEvent e where e.eventDate between :from and :to
        """)
    List<EventRow> findRows(@Param("from") LocalDate from, @Param("to") LocalDate to);
}
