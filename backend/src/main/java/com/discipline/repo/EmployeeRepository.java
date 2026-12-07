package com.discipline.repo;

import com.discipline.entity.Employee;
import java.util.List;
import java.util.Optional;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface EmployeeRepository extends JpaRepository<Employee, Long> {
    Optional<Employee> findByEmployeeCode(String employeeCode);
    boolean existsByEmployeeCode(String employeeCode);
    List<Employee> findByActiveTrue();

    /** ค้นหา: ส่ง "" แทนค่าว่าง (department/search) */
    @Query("""
        select e from Employee e
        where (:includeInactive = true or e.active = true)
          and (:department = '' or e.department = :department)
          and (:search = '' or lower(e.fullName) like lower(concat('%', :search, '%'))
                            or lower(e.employeeCode) like lower(concat('%', :search, '%')))
        """)
    Page<Employee> search(@Param("search") String search, @Param("department") String department,
                          @Param("includeInactive") boolean includeInactive, Pageable pageable);

    @Query("select distinct e.department from Employee e order by e.department")
    List<String> findDepartments();
}
