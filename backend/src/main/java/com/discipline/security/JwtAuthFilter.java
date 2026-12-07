package com.discipline.security;

import com.discipline.repo.EmployeeRepository;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import java.util.List;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.filter.OncePerRequestFilter;

/** อ่าน Authorization: Bearer <token> ทุก request แล้วบอก Spring Security ว่าใครเป็นคนเรียก */
public class JwtAuthFilter extends OncePerRequestFilter {
    private final JwtService jwtService;
    private final EmployeeRepository employees;

    public JwtAuthFilter(JwtService jwtService, EmployeeRepository employees) {
        this.jwtService = jwtService;
        this.employees = employees;
    }

    @Override
    protected void doFilterInternal(HttpServletRequest req, HttpServletResponse res, FilterChain chain)
            throws ServletException, IOException {
        String header = req.getHeader("Authorization");
        if (header != null && header.startsWith("Bearer ")) {
            AuthPrincipal p = jwtService.parse(header.substring(7));
            // พนักงานที่ถูกปิดใช้งานแล้ว ใช้ token เดิมต่อไม่ได้
            boolean valid = p != null && ("ADMIN".equals(p.role())
                    || ("EMPLOYEE".equals(p.role()) && employees.findById(p.id()).map(e -> e.isActive()).orElse(false)));
            if (valid) {
                var auth = new UsernamePasswordAuthenticationToken(
                        p, null, List.of(new SimpleGrantedAuthority("ROLE_" + p.role())));
                SecurityContextHolder.getContext().setAuthentication(auth);
            }
        }
        chain.doFilter(req, res);
    }
}
