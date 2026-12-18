package com.discipline;

import static org.junit.jupiter.api.Assertions.*;

import com.fasterxml.jackson.databind.JsonNode;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

@DisplayName("เหตุการณ์ ขาด/ลา/สาย")
class EventApiTest extends ApiTestBase {
    // ใช้พนักงานใหม่ที่ไม่มีเหตุการณ์จาก seed จะได้ตรวจตัวเลขได้แน่นอน
    private static final String DATE = "2025-03-10";

    private String body(long employeeId, String date, String type, String note) {
        return "{\"employeeId\":" + employeeId + ",\"eventDate\":\"" + date + "\",\"type\":\"" + type + "\",\"note\":\"" + note + "\"}";
    }

    @Test
    @DisplayName("เพิ่มเหตุการณ์ได้ 201 และข้อมูลพนักงานในผลตอบครบ")
    void create() throws Exception {
        String admin = adminToken();
        long id = createEmployee(admin, "EMP051", "สมหญิง ใจงาม", "บัญชี");
        JsonNode ev = json(call(POST("/api/attendance-events"), admin, body(id, DATE, "LATE", "รถติด"), 201));
        assertEquals("EMP051", ev.get("employeeCode").asText());
        assertEquals("สมหญิง ใจงาม", ev.get("employeeName").asText());
        assertEquals("LATE", ev.get("type").asText());
        assertEquals(DATE, ev.get("eventDate").asText());
    }

    @Test
    @DisplayName("พนักงานคนเดียวกันวันเดียวกันซ้ำ → 409 แต่คนละวัน/คนละคนได้")
    void duplicateDay() throws Exception {
        String admin = adminToken();
        long id = createEmployee(admin, "EMP051", "สมหญิง ใจงาม", "บัญชี");
        long other = createEmployee(admin, "EMP052", "สมชาย ใจงาม", "บัญชี");
        call(POST("/api/attendance-events"), admin, body(id, DATE, "ABSENT", ""), 201);
        call(POST("/api/attendance-events"), admin, body(id, DATE, "LEAVE", ""), 409);
        call(POST("/api/attendance-events"), admin, body(id, "2025-03-11", "LEAVE", ""), 201);
        call(POST("/api/attendance-events"), admin, body(other, DATE, "ABSENT", ""), 201);
    }

    @Test
    @DisplayName("ข้อมูลไม่ถูกต้อง → 400 (ประเภทมั่ว / ไม่มีพนักงาน / ไม่มีวันที่)")
    void validation() throws Exception {
        String admin = adminToken();
        long id = createEmployee(admin, "EMP051", "สมหญิง ใจงาม", "บัญชี");
        call(POST("/api/attendance-events"), admin, body(id, DATE, "SLEEP", ""), 400);
        call(POST("/api/attendance-events"), admin, body(99999, DATE, "LATE", ""), 400);
        call(POST("/api/attendance-events"), admin, "{\"employeeId\":" + id + ",\"type\":\"LATE\"}", 400);
    }

    @Test
    @DisplayName("แก้ไขรายการ: เปลี่ยนประเภทได้; แก้ไปชนวันของรายการอื่น 409; ไม่มี id 404")
    void update() throws Exception {
        String admin = adminToken();
        long id = createEmployee(admin, "EMP051", "สมหญิง ใจงาม", "บัญชี");
        long first = json(call(POST("/api/attendance-events"), admin, body(id, DATE, "LATE", ""), 201)).get("id").asLong();
        call(POST("/api/attendance-events"), admin, body(id, "2025-03-11", "LEAVE", ""), 201);

        JsonNode updated = json(call(PUT("/api/attendance-events/" + first), admin, body(id, DATE, "LEAVE", "ลาป่วย"), 200));
        assertEquals("LEAVE", updated.get("type").asText());
        assertEquals("ลาป่วย", updated.get("note").asText());

        call(PUT("/api/attendance-events/" + first), admin, body(id, "2025-03-11", "LEAVE", ""), 409); // ชนอีกรายการ
        call(PUT("/api/attendance-events/99999"), admin, body(id, DATE, "LEAVE", ""), 404);
    }

    @Test
    @DisplayName("ลบรายการ 204 แล้วลบซ้ำ 404")
    void delete() throws Exception {
        String admin = adminToken();
        long id = createEmployee(admin, "EMP051", "สมหญิง ใจงาม", "บัญชี");
        long evId = json(call(POST("/api/attendance-events"), admin, body(id, DATE, "LATE", ""), 201)).get("id").asLong();
        call(DELETE("/api/attendance-events/" + evId), admin, null, 204);
        call(DELETE("/api/attendance-events/" + evId), admin, null, 404);
    }

    @Test
    @DisplayName("กรองตามพนักงาน/เดือน/ประเภท และเรียงวันที่ใหม่→เก่า")
    void filterAndOrder() throws Exception {
        String admin = adminToken();
        long id = createEmployee(admin, "EMP051", "สมหญิง ใจงาม", "บัญชี");
        call(POST("/api/attendance-events"), admin, body(id, "2025-03-10", "LATE", ""), 201);
        call(POST("/api/attendance-events"), admin, body(id, "2025-03-20", "ABSENT", ""), 201);
        call(POST("/api/attendance-events"), admin, body(id, "2025-04-02", "LATE", ""), 201);

        JsonNode march = json(call(GET("/api/attendance-events?employeeId=" + id + "&year=2025&month=3"), admin, null, 200));
        assertEquals(2, march.get("totalElements").asInt());
        assertEquals("2025-03-20", march.get("content").get(0).get("eventDate").asText()); // ใหม่สุดมาก่อน

        JsonNode lateOnly = json(call(GET("/api/attendance-events?employeeId=" + id + "&type=LATE"), admin, null, 200));
        assertEquals(2, lateOnly.get("totalElements").asInt());
        lateOnly.get("content").forEach(e -> assertEquals("LATE", e.get("type").asText()));

        assertEquals(0, json(call(GET("/api/attendance-events?employeeId=" + id + "&year=2024&month=3"), admin, null, 200)).get("totalElements").asInt());
    }
}
