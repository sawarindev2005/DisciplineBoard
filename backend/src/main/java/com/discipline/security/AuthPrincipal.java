package com.discipline.security;

/** ผู้ใช้ที่ login อยู่ (ดึงมาจาก JWT) role = "ADMIN" หรือ "EMPLOYEE", id = id ในตารางของ role นั้น */
public record AuthPrincipal(String role, Long id) {
}
