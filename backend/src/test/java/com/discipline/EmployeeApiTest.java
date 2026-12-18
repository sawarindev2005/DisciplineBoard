package com.discipline;

import static org.junit.jupiter.api.Assertions.*;

import com.fasterxml.jackson.databind.JsonNode;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

@DisplayName("พนักงาน: ค้นหา / เพิ่ม / แก้ไข / ปิดใช้งาน / รีเซ็ตรหัสผ่าน")
class EmployeeApiTest extends ApiTestBase {

    @Test
    @DisplayName("รายการแบ่งหน้า: 50 คน หน้าละ 10 = 5 หน้า")
    void paging() throws Exception {
        JsonNode page = json(call(GET("/api/employees?size=10"), adminToken(), null, 200));
        assertEquals(50, page.get("totalElements").asInt());
        assertEquals(5, page.get("totalPages").asInt());
        assertEquals(10, page.get("content").size());
    }

    @Test
    @DisplayName("ค้นหาด้วยชื่อ/รหัส (ไม่สนตัวพิมพ์) และกรองแผนก")
    void searchAndFilter() throws Exception {
        String admin = adminToken();
        assertEquals(1, json(call(GET("/api/employees?search=emp007"), admin, null, 200)).get("totalElements").asInt());
        // MockMvc: ค่าภาษาไทยใน query ต้องส่งผ่าน .param() เพื่อไม่ให้ถูก encode ซ้ำ
        JsonNode it = json(call(GET("/api/employees?size=100").param("department", "ไอที"), admin, null, 200));
        assertEquals(10, it.get("totalElements").asInt());
        it.get("content").forEach(e -> assertEquals("ไอที", e.get("department").asText()));
    }

    @Test
    @DisplayName("เพิ่มพนักงาน: สำเร็จ 201, รหัสซ้ำ 409, ข้อมูลไม่ครบ 400")
    void create() throws Exception {
        String admin = adminToken();
        createEmployee(admin, "EMP051", "สมหญิง ใจงาม", "บัญชี");
        call(POST("/api/employees"), admin, "{\"employeeCode\":\"EMP051\",\"fullName\":\"ซ้ำ\",\"department\":\"ไอที\"}", 409);
        call(POST("/api/employees"), admin, "{\"employeeCode\":\"\",\"fullName\":\"x\",\"department\":\"ไอที\"}", 400);
    }

    @Test
    @DisplayName("พนักงานใหม่: รหัสผ่านเริ่มต้น = รหัสพนักงาน และถูกบังคับเปลี่ยนตอน login แรก")
    void newEmployeeMustChangePassword() throws Exception {
        createEmployee(adminToken(), "EMP051", "สมหญิง ใจงาม", "บัญชี");
        JsonNode login = json(call(POST("/api/auth/login"), null, "{\"employeeCode\":\"EMP051\",\"password\":\"EMP051\"}", 200));
        assertTrue(login.get("mustChangePassword").asBoolean());
    }

    @Test
    @DisplayName("แก้ไขชื่อ/แผนก แต่รหัสพนักงานไม่เปลี่ยน; id ที่ไม่มีได้ 404")
    void update() throws Exception {
        String admin = adminToken();
        JsonNode res = json(call(PUT("/api/employees/3"), admin, "{\"fullName\":\"ชื่อใหม่\",\"department\":\"บัญชี\",\"active\":true}", 200));
        assertEquals("ชื่อใหม่", res.get("fullName").asText());
        assertEquals("EMP003", res.get("employeeCode").asText());
        call(PUT("/api/employees/99999"), admin, "{\"fullName\":\"x\",\"department\":\"y\"}", 404);
    }

    @Test
    @DisplayName("ปิดใช้งาน = ซ่อนจากรายการปกติ แต่ยังค้นเจอเมื่อ includeInactive และเปิดกลับได้")
    void deactivateIsSoftDelete() throws Exception {
        String admin = adminToken();
        call(DELETE("/api/employees/3"), admin, null, 204);

        assertEquals(49, json(call(GET("/api/employees"), admin, null, 200)).get("totalElements").asInt());
        JsonNode all = json(call(GET("/api/employees?search=EMP003&includeInactive=true"), admin, null, 200));
        assertEquals(1, all.get("totalElements").asInt());
        assertFalse(all.get("content").get(0).get("active").asBoolean());

        call(PUT("/api/employees/3"), admin, "{\"fullName\":\"x\",\"department\":\"ไอที\",\"active\":true}", 200); // เปิดใช้งานกลับ
        assertEquals(50, json(call(GET("/api/employees"), admin, null, 200)).get("totalElements").asInt());
    }

    @Test
    @DisplayName("รีเซ็ตรหัสผ่าน: ได้รหัสชั่วคราว ใช้ login ได้ และถูกบังคับเปลี่ยน; รหัสเดิมใช้ไม่ได้แล้ว")
    void resetPassword() throws Exception {
        String temp = json(call(POST("/api/employees/3/reset-password"), adminToken(), null, 200)).get("temporaryPassword").asText();
        assertTrue(temp.length() >= 8);
        call(POST("/api/auth/login"), null, "{\"employeeCode\":\"EMP003\",\"password\":\"pass1234\"}", 401);
        JsonNode login = json(call(POST("/api/auth/login"), null, "{\"employeeCode\":\"EMP003\",\"password\":\"" + temp + "\"}", 200));
        assertTrue(login.get("mustChangePassword").asBoolean());
    }

    @Test
    @DisplayName("รายชื่อแผนก")
    void departments() throws Exception {
        JsonNode depts = json(call(GET("/api/departments"), adminToken(), null, 200));
        assertTrue(depts.size() >= 5);
    }
}
