package com.discipline;

import static org.junit.jupiter.api.Assertions.*;

import com.fasterxml.jackson.databind.JsonNode;
import java.util.HashSet;
import java.util.Iterator;
import java.util.Set;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

@DisplayName("อันดับ: รายเดือน / รายปี / สิทธิ์การเห็นข้อมูล")
class RankingApiTest extends ApiTestBase {
    // ปีที่ไม่มีข้อมูลตัวอย่าง (seed ใส่แค่ 3 เดือนล่าสุด) → เหลือเฉพาะเหตุการณ์ที่เทสสร้างเอง
    private static final String CLEAN_MONTH = "period=MONTH&year=2020&month=5";

    private JsonNode find(JsonNode ranking, String code) {
        for (JsonNode r : ranking) if (r.get("employeeCode").asText().equals(code)) return r;
        throw new AssertionError("ไม่พบ " + code + " ในอันดับ");
    }

    private void addEvent(String admin, long empId, String date, String type) throws Exception {
        call(POST("/api/attendance-events"), admin,
                "{\"employeeId\":" + empId + ",\"eventDate\":\"" + date + "\",\"type\":\"" + type + "\"}", 201);
    }

    @Test
    @DisplayName("เดือนที่ไม่มีเหตุการณ์: ทุกคน 100 คะแนน อันดับ 1 เท่ากันหมด")
    void everyoneTiedWhenNoEvents() throws Exception {
        JsonNode ranking = json(call(GET("/api/rankings?" + CLEAN_MONTH), adminToken(), null, 200));
        assertEquals(50, ranking.size());
        ranking.forEach(r -> {
            assertEquals(100.0, r.get("score").asDouble());
            assertEquals(1, r.get("rank").asInt());
        });
    }

    @Test
    @DisplayName("หักคะแนนตามประเภท: ขาด−5 ลา−1 สาย−10 และนับจำนวนครั้ง")
    void scoreDeduction() throws Exception {
        String admin = adminToken();
        addEvent(admin, 1, "2020-05-04", "ABSENT");
        addEvent(admin, 1, "2020-05-05", "LEAVE");
        addEvent(admin, 1, "2020-05-06", "LEAVE");
        addEvent(admin, 1, "2020-05-07", "LATE");

        JsonNode e1 = find(json(call(GET("/api/rankings?" + CLEAN_MONTH), admin, null, 200)), "EMP001");
        assertEquals(100 - 5 - 2 - 10, e1.get("score").asDouble()); // 83
        assertEquals(1, e1.get("absentCount").asInt());
        assertEquals(2, e1.get("leaveCount").asInt());
        assertEquals(1, e1.get("lateCount").asInt());
    }

    @Test
    @DisplayName("อันดับ: คะแนนเท่ากันได้อันดับเท่ากัน คนถัดไปข้ามเลข และเรียงคะแนนมาก→น้อย")
    void competitionRanking() throws Exception {
        String admin = adminToken();
        addEvent(admin, 1, "2020-05-04", "LEAVE"); // EMP001 = 99
        addEvent(admin, 2, "2020-05-04", "LEAVE"); // EMP002 = 99
        addEvent(admin, 3, "2020-05-04", "LATE");  // EMP003 = 90

        JsonNode ranking = json(call(GET("/api/rankings?" + CLEAN_MONTH), admin, null, 200));
        int tied100 = 47; // 50 คน − 3 คนที่ถูกหัก
        assertEquals(1, find(ranking, "EMP004").get("rank").asInt());                   // 100 คะแนน → อันดับ 1
        assertEquals(tied100 + 1, find(ranking, "EMP001").get("rank").asInt());         // 99 → ข้ามไปอันดับ 48
        assertEquals(tied100 + 1, find(ranking, "EMP002").get("rank").asInt());
        assertEquals(tied100 + 3, find(ranking, "EMP003").get("rank").asInt());         // 90 → อันดับ 50
        for (int i = 1; i < ranking.size(); i++) {
            assertTrue(ranking.get(i).get("score").asDouble() <= ranking.get(i - 1).get("score").asDouble());
        }
    }

    @Test
    @DisplayName("รายปี = เฉลี่ยคะแนน 12 เดือน (สายเดือนเดียว −10 → 100 − 10/12 = 99.17)")
    void yearIsAverageOfTwelveMonths() throws Exception {
        String admin = adminToken();
        addEvent(admin, 1, "2020-05-04", "LATE");
        JsonNode e1 = find(json(call(GET("/api/rankings?period=YEAR&year=2020"), admin, null, 200)), "EMP001");
        assertEquals(99.17, e1.get("score").asDouble(), 0.001);
        assertEquals(1, e1.get("lateCount").asInt());
    }

    @Test
    @DisplayName("พนักงานที่ปิดใช้งานไม่อยู่ในอันดับ")
    void inactiveExcluded() throws Exception {
        String admin = adminToken();
        call(DELETE("/api/employees/3"), admin, null, 204);
        JsonNode ranking = json(call(GET("/api/rankings?" + CLEAN_MONTH), admin, null, 200));
        assertEquals(49, ranking.size());
        ranking.forEach(r -> assertNotEquals("EMP003", r.get("employeeCode").asText()));
    }

    @Test
    @DisplayName("พารามิเตอร์ผิด → 400 (period มั่ว / เดือนเกิน / รายเดือนไม่ส่ง month)")
    void badParams() throws Exception {
        String admin = adminToken();
        call(GET("/api/rankings?period=WEEK&year=2020"), admin, null, 400);
        call(GET("/api/rankings?period=MONTH&year=2020&month=13"), admin, null, 400);
        call(GET("/api/rankings?period=MONTH&year=2020"), admin, null, 400);
    }

    @Test
    @DisplayName("10 อันดับแรกของพนักงาน: มีแค่ rank/ชื่อ/คะแนน/me ไม่เผยรหัส-แผนกของคนอื่น และ me=true เฉพาะแถวตัวเอง")
    void top10HidesOthersDetails() throws Exception {
        String admin = adminToken();
        JsonNode top = json(call(GET("/api/rankings/top10?" + CLEAN_MONTH), employeeToken("EMP004"), null, 200));
        assertEquals(10, top.size());
        top.forEach(r -> assertEquals(Set.of("rank", "fullName", "score", "me"), fieldNames(r)));

        // หาคนที่ติดอันดับแรกสุด (ทุกคนคะแนนเท่ากัน เรียงตามชื่อ) แล้ว login เป็นคนนั้น → แถวแรกต้อง me=true
        String firstName = top.get(0).get("fullName").asText();
        JsonNode found = json(call(GET("/api/employees?size=5").param("search", firstName), admin, null, 200));
        String code = found.get("content").get(0).get("employeeCode").asText();
        JsonNode asHim = json(call(GET("/api/rankings/top10?" + CLEAN_MONTH), employeeToken(code), null, 200));
        assertTrue(asHim.get(0).get("me").asBoolean());
        long mine = 0;
        for (JsonNode r : asHim) if (r.get("me").asBoolean()) mine++;
        assertEquals(1, mine);
    }

    @Test
    @DisplayName("คะแนนของตัวเอง /api/me/score: คะแนน จำนวนครั้ง และอันดับ")
    void myScore() throws Exception {
        String admin = adminToken();
        addEvent(admin, 3, "2020-05-04", "ABSENT");
        addEvent(admin, 3, "2020-05-05", "LATE");
        JsonNode me = json(call(GET("/api/me/score?" + CLEAN_MONTH), employeeToken("EMP003"), null, 200));
        assertEquals(85.0, me.get("score").asDouble());
        assertEquals(1, me.get("absentCount").asInt());
        assertEquals(1, me.get("lateCount").asInt());
        assertEquals(50, me.get("rank").asInt()); // คะแนนต่ำสุดคนเดียว
    }

    private static Set<String> fieldNames(JsonNode node) {
        Set<String> names = new HashSet<>();
        Iterator<String> it = node.fieldNames();
        it.forEachRemaining(names::add);
        return names;
    }
}
