package com.discipline.security;

import io.jsonwebtoken.Claims;
import io.jsonwebtoken.JwtException;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.util.Date;
import javax.crypto.SecretKey;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

/** สร้างและตรวจสอบ JWT */
@Service
public class JwtService {
    private final SecretKey key;
    private final Duration expire;

    public JwtService(@Value("${app.jwt.secret}") String secret,
                      @Value("${app.jwt.expire-hours}") long expireHours) {
        byte[] bytes = secret.getBytes(StandardCharsets.UTF_8);
        if (bytes.length < 32) {
            throw new IllegalStateException("JWT_SECRET ต้องยาวอย่างน้อย 32 ตัวอักษร");
        }
        this.key = Keys.hmacShaKeyFor(bytes);
        this.expire = Duration.ofHours(expireHours);
    }

    public String create(AuthPrincipal p) {
        Date now = new Date();
        return Jwts.builder()
                .subject(String.valueOf(p.id()))
                .claim("role", p.role())
                .issuedAt(now)
                .expiration(new Date(now.getTime() + expire.toMillis()))
                .signWith(key)
                .compact();
    }

    /** ถอด token → ถ้าผิด/หมดอายุ คืน null */
    public AuthPrincipal parse(String token) {
        try {
            Claims c = Jwts.parser().verifyWith(key).build().parseSignedClaims(token).getPayload();
            return new AuthPrincipal(c.get("role", String.class), Long.valueOf(c.getSubject()));
        } catch (JwtException | IllegalArgumentException e) {
            return null;
        }
    }
}
