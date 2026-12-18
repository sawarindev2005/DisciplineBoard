package com.discipline;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;
import org.springframework.transaction.annotation.Transactional;

/**
 * คลาสแม่ของเทส API ทุกไฟล์ — รวมของที่ใช้ซ้ำไว้ที่เดียว
 *
 * - @SpringBootTest: เปิดแอปจริงทั้งตัว (แต่ใช้ฐานข้อมูล H2 ในหน่วยความจำแทน MySQL)
 * - @Transactional: ทุกเทสรันใน transaction แล้ว "ย้อนกลับ" ตอนจบ → ข้อมูลที่เทสเพิ่ม/ลบ
 *   ไม่รั่วไปหาเทสอื่น (แต่ละเทสเริ่มจากข้อมูลตัวอย่างของ DataSeeder เหมือนกันเสมอ)
 * - ข้อมูลตัวอย่างที่เทสพึ่งพา: admin/admin1234, EMP001–EMP050 รหัสผ่าน pass1234 (EMP050 ต้องเปลี่ยนรหัสผ่าน)
 */
@SpringBootTest(properties = {
        "spring.datasource.url=jdbc:h2:mem:testdb;MODE=MySQL;DATABASE_TO_LOWER=TRUE;DB_CLOSE_DELAY=-1",
        "spring.datasource.username=sa",
        "spring.datasource.password="
})
@AutoConfigureMockMvc
@Transactional
abstract class ApiTestBase {
    @Autowired protected MockMvc mvc;
    @Autowired protected ObjectMapper om;

    // ---- ตัวสร้าง request (ตั้งชื่อสั้นๆ ให้เทสอ่านง่าย) ----
    protected static MockHttpServletRequestBuilder GET(String url) { return get(url); }
    protected static MockHttpServletRequestBuilder POST(String url) { return post(url); }
    protected static MockHttpServletRequestBuilder PUT(String url) { return put(url); }
    protected static MockHttpServletRequestBuilder DELETE(String url) { return delete(url); }

    /**
     * ยิง request แล้วเช็กว่า HTTP status ตรงที่คาด (ถ้าไม่ตรง ข้อความ error จะบอก url และ body ที่ได้)
     * token = null คือยังไม่ login, json = null คือไม่มี body
     */
    protected MvcResult call(MockHttpServletRequestBuilder req, String token, String json, int expectedStatus) throws Exception {
        if (token != null) req.header("Authorization", "Bearer " + token);
        if (json != null) req.contentType(MediaType.APPLICATION_JSON).content(json);
        MvcResult result = mvc.perform(req).andReturn();
        assertEquals(expectedStatus, result.getResponse().getStatus(),
                "HTTP status ไม่ตรง: " + result.getRequest().getRequestURI() + " → " + result.getResponse().getContentAsString());
        return result;
    }

    /** แปลงผลตอบเป็น JSON ให้อ่านฟิลด์ได้ เช่น json(r).get("token").asText() */
    protected JsonNode json(MvcResult result) throws Exception {
        return om.readTree(result.getResponse().getContentAsString());
    }

    // ---- login ----
    protected String adminToken() throws Exception {
        return json(call(POST("/api/auth/admin/login"), null,
                "{\"username\":\"admin\",\"password\":\"admin1234\"}", 200)).get("token").asText();
    }

    protected String employeeToken(String code, String password) throws Exception {
        return json(call(POST("/api/auth/login"), null,
                "{\"employeeCode\":\"" + code + "\",\"password\":\"" + password + "\"}", 200)).get("token").asText();
    }

    /** login พนักงานตัวอย่าง (รหัสผ่าน pass1234) */
    protected String employeeToken(String code) throws Exception {
        return employeeToken(code, "pass1234");
    }

    /** เพิ่มพนักงานใหม่ผ่าน API แล้วคืน id (รหัสผ่านเริ่มต้น = รหัสพนักงาน) */
    protected long createEmployee(String admin, String code, String name, String dept) throws Exception {
        String body = "{\"employeeCode\":\"" + code + "\",\"fullName\":\"" + name + "\",\"department\":\"" + dept + "\",\"active\":true}";
        return json(call(POST("/api/employees"), admin, body, 201)).get("id").asLong();
    }
}
