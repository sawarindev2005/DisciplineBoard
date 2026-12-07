package com.discipline;

import static org.junit.jupiter.api.Assertions.*;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.time.LocalDate;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;

/** ทดสอบ flow หลักของ API ทั้งระบบ (ใช้ข้อมูลตัวอย่างจาก DataSeeder) */
@SpringBootTest(properties = {
    "spring.datasource.url=jdbc:h2:mem:testdb;MODE=MySQL;DATABASE_TO_LOWER=TRUE;DB_CLOSE_DELAY=-1",
    "spring.datasource.username=sa",
    "spring.datasource.password="
})
@AutoConfigureMockMvc
class ApiFlowTest {
    @Autowired MockMvc mvc;
    @Autowired ObjectMapper om;

    private MvcResult call(MockHttpServletRequestBuilder b, String token, String json, int expect) throws Exception {
        if (token != null) b.header("Authorization", "Bearer " + token);
        if (json != null) b.contentType(MediaType.APPLICATION_JSON).content(json);
        MvcResult r = mvc.perform(b).andReturn();
        assertEquals(expect, r.getResponse().getStatus(), b.buildRequest(new org.springframework.mock.web.MockServletContext()).getRequestURI() + " -> " + r.getResponse().getContentAsString());
        return r;
    }

    private JsonNode json(MvcResult r) throws Exception {
        return om.readTree(r.getResponse().getContentAsString());
    }

    @Test
    void fullFlow() throws Exception {
        // ---- login ----
        call(org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post("/api/auth/admin/login"), null, "{\"username\":\"admin\",\"password\":\"bad\"}", 401);
        String admin = json(call(post("/api/auth/admin/login"), null, "{\"username\":\"admin\",\"password\":\"admin1234\"}", 200)).get("token").asText();
        call(post("/api/auth/login"), null, "{\"employeeCode\":\"EMP003\",\"password\":\"bad\"}", 401);
        JsonNode emp = json(call(post("/api/auth/login"), null, "{\"employeeCode\":\"EMP003\",\"password\":\"pass1234\"}", 200));
        String empToken = emp.get("token").asText();
        assertEquals("EMPLOYEE", emp.get("role").asText());
        assertFalse(emp.get("mustChangePassword").asBoolean());
        assertTrue(json(call(post("/api/auth/login"), null, "{\"employeeCode\":\"EMP050\",\"password\":\"pass1234\"}", 200)).get("mustChangePassword").asBoolean());

        // ---- สิทธิ์ ----
        call(get("/api/employees"), null, null, 401);
        call(get("/api/employees"), empToken, null, 403);
        call(get("/api/rankings/top10?period=MONTH&year=2026&month=12"), admin, null, 403);
        call(get("/api/employees"), "garbage", null, 401);

        // ---- อันดับ ----
        LocalDate now = LocalDate.now();
        String q = "period=MONTH&year=" + now.getYear() + "&month=" + now.getMonthValue();
        JsonNode ranks = json(call(get("/api/rankings?" + q), admin, null, 200));
        assertEquals(50, ranks.size());
        assertEquals(1, ranks.get(0).get("rank").asInt());
        for (int i = 1; i < ranks.size(); i++) { // คะแนนต้องไม่เพิ่มขึ้น และอันดับเท่ากันเมื่อคะแนนเท่ากัน
            double prev = ranks.get(i - 1).get("score").asDouble(), cur = ranks.get(i).get("score").asDouble();
            assertTrue(cur <= prev);
            if (cur == prev) assertEquals(ranks.get(i - 1).get("rank").asInt(), ranks.get(i).get("rank").asInt());
        }
        JsonNode top = json(call(get("/api/rankings/top10?" + q), empToken, null, 200));
        assertEquals(10, top.size());
        assertFalse(top.get(0).has("employeeCode"));   // พนักงานต้องไม่เห็นรหัส/แผนกของคนอื่น
        assertFalse(top.get(0).has("department"));
        JsonNode mine = json(call(get("/api/me/score?" + q), empToken, null, 200));
        assertTrue(mine.get("rank").asInt() >= 1);
        JsonNode year = json(call(get("/api/rankings?period=YEAR&year=" + now.getYear()), admin, null, 200));
        assertTrue(year.get(0).get("score").asDouble() >= 99.0); // เฉลี่ย 12 เดือน คะแนนสูงสุดต้องใกล้ 100

        // ---- พนักงาน ----
        JsonNode page = json(call(get("/api/employees?size=10"), admin, null, 200));
        assertEquals(50, page.get("totalElements").asInt());
        assertEquals(5, page.get("totalPages").asInt());
        assertEquals(10, json(call(get("/api/employees?size=100").param("department", "ไอที"), admin, null, 200)).get("totalElements").asInt());
        assertEquals(1, json(call(get("/api/employees?search=emp007"), admin, null, 200)).get("totalElements").asInt());
        call(post("/api/employees"), admin, "{\"employeeCode\":\"EMP001\",\"fullName\":\"ซ้ำ\",\"department\":\"ไอที\"}", 409);
        JsonNode created = json(call(post("/api/employees"), admin, "{\"employeeCode\":\"EMP051\",\"fullName\":\"สมหญิง ใจงาม\",\"department\":\"บัญชี\",\"active\":true}", 201));
        long newId = created.get("id").asLong();
        JsonNode firstLogin = json(call(post("/api/auth/login"), null, "{\"employeeCode\":\"EMP051\",\"password\":\"EMP051\"}", 200));
        assertTrue(firstLogin.get("mustChangePassword").asBoolean());
        String newToken = firstLogin.get("token").asText();
        call(post("/api/auth/change-password"), newToken, "{\"oldPassword\":\"wrongwrong\",\"newPassword\":\"newpass123\"}", 400);
        call(post("/api/auth/change-password"), newToken, "{\"oldPassword\":\"EMP051\",\"newPassword\":\"short\"}", 400);
        call(post("/api/auth/change-password"), newToken, "{\"oldPassword\":\"EMP051\",\"newPassword\":\"newpass123\"}", 204);
        assertFalse(json(call(post("/api/auth/login"), null, "{\"employeeCode\":\"EMP051\",\"password\":\"newpass123\"}", 200)).get("mustChangePassword").asBoolean());

        // ---- เหตุการณ์: ซ้ำวัน = 409, แก้/ลบ, คะแนนเปลี่ยนตาม ----
        String ev = "{\"employeeId\":" + newId + ",\"eventDate\":\"" + now.withDayOfMonth(1) + "\",\"type\":\"LATE\",\"note\":\"รถติด\"}";
        JsonNode evCreated = json(call(post("/api/attendance-events"), admin, ev, 201));
        call(post("/api/attendance-events"), admin, ev, 409);
        JsonNode newRank = json(call(get("/api/rankings?" + q), admin, null, 200));
        JsonNode row = null;
        for (JsonNode n : newRank) if (n.get("employeeCode").asText().equals("EMP051")) row = n;
        assertEquals(90.0, row.get("score").asDouble());
        assertEquals(1, row.get("lateCount").asInt());
        JsonNode list = json(call(get("/api/attendance-events?employeeId=" + newId + "&year=" + now.getYear() + "&month=" + now.getMonthValue() + "&type=LATE"), admin, null, 200));
        assertEquals(1, list.get("totalElements").asInt());
        assertEquals("EMP051", list.get("content").get(0).get("employeeCode").asText());
        long evId = evCreated.get("id").asLong();
        call(put("/api/attendance-events/" + evId), admin, ev.replace("LATE", "LEAVE"), 200);

        // ---- แก้ score-rules → คะแนนย้อนหลังเปลี่ยน ----
        call(put("/api/score-rules"), admin, "{\"absentDeduction\":-1,\"leaveDeduction\":1,\"lateDeduction\":10}", 400);
        call(put("/api/score-rules"), admin, "{\"absentDeduction\":5,\"leaveDeduction\":4,\"lateDeduction\":10}", 200);
        JsonNode r2 = json(call(get("/api/rankings?" + q), admin, null, 200));
        for (JsonNode n : r2) if (n.get("employeeCode").asText().equals("EMP051")) assertEquals(96.0, n.get("score").asDouble());
        call(delete("/api/attendance-events/" + evId), admin, null, 204);
        call(delete("/api/attendance-events/" + evId), admin, null, 404);
        call(put("/api/score-rules"), admin, "{\"absentDeduction\":5,\"leaveDeduction\":1,\"lateDeduction\":10}", 200);

        // ---- ปิดใช้งาน: login ไม่ได้, token เดิมใช้ไม่ได้, ไม่อยู่ในอันดับ, ค้นเจอเมื่อ includeInactive ----
        call(delete("/api/employees/" + newId), admin, null, 204);
        call(post("/api/auth/login"), null, "{\"employeeCode\":\"EMP051\",\"password\":\"newpass123\"}", 401);
        call(get("/api/me/score?" + q), newToken, null, 401);
        assertEquals(50, json(call(get("/api/rankings?" + q), admin, null, 200)).size());
        assertEquals(0, json(call(get("/api/employees?search=EMP051"), admin, null, 200)).get("totalElements").asInt());
        assertEquals(1, json(call(get("/api/employees?search=EMP051&includeInactive=true"), admin, null, 200)).get("totalElements").asInt());

        // ---- รีเซ็ตรหัสผ่าน ----
        String tmp = json(call(post("/api/employees/3/reset-password"), admin, null, 200)).get("temporaryPassword").asText();
        assertTrue(json(call(post("/api/auth/login"), null, "{\"employeeCode\":\"EMP003\",\"password\":\"" + tmp + "\"}", 200)).get("mustChangePassword").asBoolean());
        assertTrue(json(call(get("/api/departments"), admin, null, 200)).size() >= 5);
    }

    private static MockHttpServletRequestBuilder get(String u) { return org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get(u); }
    private static MockHttpServletRequestBuilder post(String u) { return org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post(u); }
    private static MockHttpServletRequestBuilder put(String u) { return org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put(u); }
    private static MockHttpServletRequestBuilder delete(String u) { return org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete(u); }
}
