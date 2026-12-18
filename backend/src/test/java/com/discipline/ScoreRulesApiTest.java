package com.discipline;

import static org.junit.jupiter.api.Assertions.*;

import com.fasterxml.jackson.databind.JsonNode;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

@DisplayName("ตั้งค่าคะแนนที่หัก")
class ScoreRulesApiTest extends ApiTestBase {

    @Test
    @DisplayName("ค่าเริ่มต้น 5 / 1 / 10")
    void defaults() throws Exception {
        JsonNode r = json(call(GET("/api/score-rules"), adminToken(), null, 200));
        assertEquals(5, r.get("absentDeduction").asInt());
        assertEquals(1, r.get("leaveDeduction").asInt());
        assertEquals(10, r.get("lateDeduction").asInt());
    }

    @Test
    @DisplayName("ค่าติดลบ → 400 และค่าเดิมไม่เปลี่ยน")
    void rejectNegative() throws Exception {
        String admin = adminToken();
        call(PUT("/api/score-rules"), admin, "{\"absentDeduction\":-1,\"leaveDeduction\":1,\"lateDeduction\":10}", 400);
        assertEquals(5, json(call(GET("/api/score-rules"), admin, null, 200)).get("absentDeduction").asInt());
    }

    @Test
    @DisplayName("แก้ค่าแล้วคะแนนย้อนหลังเปลี่ยนตามทันที (คำนวณสดไม่เก็บคะแนน)")
    void changeAffectsPastScores() throws Exception {
        String admin = adminToken();
        call(POST("/api/attendance-events"), admin, "{\"employeeId\":1,\"eventDate\":\"2020-05-04\",\"type\":\"LEAVE\"}", 201);
        String url = "/api/rankings?period=MONTH&year=2020&month=5";
        assertEquals(99.0, scoreOf(json(call(GET(url), admin, null, 200)), "EMP001")); // ลา −1

        call(PUT("/api/score-rules"), admin, "{\"absentDeduction\":5,\"leaveDeduction\":4,\"lateDeduction\":10}", 200);
        assertEquals(96.0, scoreOf(json(call(GET(url), admin, null, 200)), "EMP001")); // ลา −4
    }

    @Test
    @DisplayName("พนักงานแก้ค่าไม่ได้ (403)")
    void employeeForbidden() throws Exception {
        call(PUT("/api/score-rules"), employeeToken("EMP003"), "{\"absentDeduction\":0,\"leaveDeduction\":0,\"lateDeduction\":0}", 403);
    }

    private double scoreOf(JsonNode ranking, String code) {
        for (JsonNode r : ranking) if (r.get("employeeCode").asText().equals(code)) return r.get("score").asDouble();
        throw new AssertionError("ไม่พบ " + code);
    }
}
