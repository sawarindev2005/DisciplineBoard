package com.discipline;

import static org.junit.jupiter.api.Assertions.*;

import com.fasterxml.jackson.databind.JsonNode;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

@DisplayName("Auth: login / สิทธิ์ / เปลี่ยนรหัสผ่าน")
class AuthApiTest extends ApiTestBase {

    @Test
    @DisplayName("login ผู้ดูแล: รหัสผิด 401, รหัสถูกได้ token + role ADMIN")
    void adminLogin() throws Exception {
        call(POST("/api/auth/admin/login"), null, "{\"username\":\"admin\",\"password\":\"bad\"}", 401);
        JsonNode res = json(call(POST("/api/auth/admin/login"), null, "{\"username\":\"admin\",\"password\":\"admin1234\"}", 200));
        assertEquals("ADMIN", res.get("role").asText());
        assertFalse(res.get("token").asText().isBlank());
    }

    @Test
    @DisplayName("login พนักงาน: รหัสผิด/ไม่มีรหัสนี้ตอบ 401 เหมือนกัน (ไม่บอกว่าผิดตรงไหน)")
    void employeeLoginFails() throws Exception {
        call(POST("/api/auth/login"), null, "{\"employeeCode\":\"EMP003\",\"password\":\"bad\"}", 401);
        call(POST("/api/auth/login"), null, "{\"employeeCode\":\"NOPE999\",\"password\":\"pass1234\"}", 401);
    }

    @Test
    @DisplayName("login พนักงาน: สำเร็จ ได้ role EMPLOYEE และ mustChangePassword ตามจริง")
    void employeeLoginOk() throws Exception {
        JsonNode normal = json(call(POST("/api/auth/login"), null, "{\"employeeCode\":\"EMP003\",\"password\":\"pass1234\"}", 200));
        assertEquals("EMPLOYEE", normal.get("role").asText());
        assertFalse(normal.get("mustChangePassword").asBoolean());

        JsonNode forced = json(call(POST("/api/auth/login"), null, "{\"employeeCode\":\"EMP050\",\"password\":\"pass1234\"}", 200));
        assertTrue(forced.get("mustChangePassword").asBoolean());
    }

    @Test
    @DisplayName("ไม่ส่งข้อมูลครบ → 400")
    void loginValidation() throws Exception {
        call(POST("/api/auth/login"), null, "{\"employeeCode\":\"\",\"password\":\"x\"}", 400);
    }

    @Test
    @DisplayName("สิทธิ์: ไม่ login 401, token มั่ว 401, พนักงานเข้าส่วนผู้ดูแล 403 และกลับกัน")
    void authorization() throws Exception {
        call(GET("/api/employees"), null, null, 401);
        call(GET("/api/employees"), "garbage", null, 401);
        call(GET("/api/employees"), employeeToken("EMP003"), null, 403);
        call(GET("/api/score-rules"), employeeToken("EMP003"), null, 403);
        call(GET("/api/rankings/top10?period=MONTH&year=2026&month=12"), adminToken(), null, 403);
    }

    @Test
    @DisplayName("เปลี่ยนรหัสผ่าน: รหัสเดิมผิด 400, รหัสใหม่สั้นเกิน 400, สำเร็จ 204 แล้ว login ด้วยรหัสใหม่ได้ + ปลด mustChange")
    void changePassword() throws Exception {
        String token = employeeToken("EMP050"); // ถูกบังคับเปลี่ยนรหัสผ่าน
        call(POST("/api/auth/change-password"), token, "{\"oldPassword\":\"wrongwrong\",\"newPassword\":\"newpass123\"}", 400);
        call(POST("/api/auth/change-password"), token, "{\"oldPassword\":\"pass1234\",\"newPassword\":\"short\"}", 400);
        call(POST("/api/auth/change-password"), token, "{\"oldPassword\":\"pass1234\",\"newPassword\":\"newpass123\"}", 204);

        call(POST("/api/auth/login"), null, "{\"employeeCode\":\"EMP050\",\"password\":\"pass1234\"}", 401); // รหัสเก่าใช้ไม่ได้แล้ว
        JsonNode again = json(call(POST("/api/auth/login"), null, "{\"employeeCode\":\"EMP050\",\"password\":\"newpass123\"}", 200));
        assertFalse(again.get("mustChangePassword").asBoolean());
    }

    @Test
    @DisplayName("เปลี่ยนรหัสผ่านต้อง login ก่อน")
    void changePasswordNeedsLogin() throws Exception {
        call(POST("/api/auth/change-password"), null, "{\"oldPassword\":\"a\",\"newPassword\":\"newpass123\"}", 401);
    }

    @Test
    @DisplayName("พนักงานที่ถูกปิดใช้งาน: login ไม่ได้ และ token เดิมใช้ต่อไม่ได้")
    void deactivatedEmployeeIsLockedOut() throws Exception {
        String admin = adminToken();
        String empToken = employeeToken("EMP003");
        call(GET("/api/me/score?period=MONTH&year=2026&month=12"), empToken, null, 200);

        call(DELETE("/api/employees/3"), admin, null, 204); // EMP003 คือ id 3

        call(POST("/api/auth/login"), null, "{\"employeeCode\":\"EMP003\",\"password\":\"pass1234\"}", 401);
        call(GET("/api/me/score?period=MONTH&year=2026&month=12"), empToken, null, 401);
    }
}
