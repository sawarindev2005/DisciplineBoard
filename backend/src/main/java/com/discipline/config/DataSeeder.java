package com.discipline.config;

import com.discipline.entity.*;
import com.discipline.repo.*;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

/**
 * สร้างข้อมูลตัวอย่างตอนฐานข้อมูลยังว่าง (ปิดได้ด้วย SEED_ENABLED=false)
 *  - ผู้ดูแล: admin / admin1234
 *  - พนักงาน EMP001–EMP050 รหัสผ่านทุกคน: pass1234 (EMP050 จะถูกบังคับเปลี่ยนรหัสผ่านตอน login แรก)
 *  - เหตุการณ์ขาด/ลา/สายตัวอย่างใน 3 เดือนล่าสุด
 */
@Component
public class DataSeeder implements ApplicationRunner {
    private static final Logger log = LoggerFactory.getLogger(DataSeeder.class);
    private static final String[] FIRST = {"สมชาย", "วราภรณ์", "ณัฐพล", "กมลชนก", "ธนากร", "พิมพ์ชนก", "อนุชา", "สุภาวดี", "ปิยะพงษ์", "รัชนี"};
    private static final String[] LAST = {"ใจดี", "ทองดี", "แก้วมณี", "ศรีสุข", "บุญมา"};
    private static final String[] DEPTS = {"ฝ่ายขาย", "บัญชี", "ไอที", "บุคคล", "การตลาด"};

    private final AdminUserRepository admins;
    private final EmployeeRepository employees;
    private final AttendanceEventRepository events;
    private final PasswordEncoder encoder;
    private final boolean enabled;

    public DataSeeder(AdminUserRepository admins, EmployeeRepository employees, AttendanceEventRepository events,
                      PasswordEncoder encoder, @Value("${app.seed-enabled}") boolean enabled) {
        this.admins = admins;
        this.employees = employees;
        this.events = events;
        this.encoder = encoder;
        this.enabled = enabled;
    }

    @Override
    public void run(ApplicationArguments args) {
        if (!enabled) return;
        if (admins.count() == 0) {
            AdminUser a = new AdminUser();
            a.setUsername("admin");
            a.setFullName("ผู้ดูแลระบบ");
            a.setPasswordHash(encoder.encode("admin1234"));
            admins.save(a);
            log.info("สร้างผู้ดูแลตัวอย่าง: admin / admin1234");
        }
        if (employees.count() > 0) return;

        String hash = encoder.encode("pass1234"); // ใช้ hash เดียวกันทั้ง 50 คนเพื่อให้ seed เร็ว
        List<Employee> list = new ArrayList<>();
        for (int i = 0; i < 50; i++) {
            Employee e = new Employee();
            e.setEmployeeCode(String.format("EMP%03d", i + 1));
            e.setFullName(FIRST[i % 10] + " " + LAST[i / 10]);
            e.setDepartment(DEPTS[i % 5]);
            e.setPasswordHash(hash);
            e.setMustChangePassword(i == 49);
            list.add(e);
        }
        employees.saveAll(list);

        // เหตุการณ์ตัวอย่าง: พนักงานลำดับที่ i มีเหตุการณ์ถ้า i % 3 != 0 (วันที่ไม่ซ้ำกันต่อคน)
        LocalDate today = LocalDate.now();
        EventType[] types = EventType.values();
        List<AttendanceEvent> evs = new ArrayList<>();
        for (int i = 0; i < 50; i++) {
            if (i % 3 == 0) continue;
            for (int m = 0; m < 3; m++) {
                LocalDate base = today.minusMonths(m).withDayOfMonth(1);
                int n = (i + m) % 3; // 0-2 รายการต่อเดือน
                for (int k = 0; k < n; k++) {
                    AttendanceEvent ev = new AttendanceEvent();
                    ev.setEmployee(list.get(i));
                    ev.setEventDate(base.plusDays(((i * 3 + k * 7 + m) % 27)));
                    ev.setType(types[(i + k) % 3]);
                    evs.add(ev);
                }
            }
        }
        // กันวันซ้ำของพนักงานคนเดียวกัน (unique constraint)
        java.util.Set<String> seen = new java.util.HashSet<>();
        evs.removeIf(ev -> !seen.add(ev.getEmployee().getEmployeeCode() + ev.getEventDate()));
        events.saveAll(evs);
        log.info("สร้างพนักงานตัวอย่าง 50 คน (รหัสผ่าน pass1234) และเหตุการณ์ {} รายการ", evs.size());
    }
}
