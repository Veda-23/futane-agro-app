package com.futaneagro.config;

import com.futaneagro.security.JwtRequestFilter;
import com.futaneagro.security.UpgradingPasswordEncoder;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.config.annotation.authentication.configuration.AuthenticationConfiguration;
import org.springframework.security.config.annotation.method.configuration.EnableMethodSecurity;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;
import org.springframework.security.web.header.writers.ReferrerPolicyHeaderWriter;
import org.springframework.security.web.header.writers.StaticHeadersWriter;
import org.springframework.security.web.util.matcher.AnyRequestMatcher;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;

import java.util.Arrays;

/**
 * Master Enterprise Security & Access Control Configuration.
 * <p>
 * Implements end-to-end defense-in-depth protection across the HTTP network layer:
 * <ul>
 *   <li><b>Stateless Architecture:</b> Disables HTTP sessions ({@link SessionCreationPolicy#STATELESS}) and CSRF
 *       tokens, delegating authentication entirely to short-lived cryptographic Bearer JWTs.</li>
 *   <li><b>Role-Based Path Authorizations (RBAC):</b>
 *     <ul>
 *       <li>Public endpoints: {@code /api/users/login}, {@code /ws-erp/**}, {@code /api/webhooks/razorpay}, {@code /api/v1/storefront/**}, {@code /api/health}.</li>
 *       <li>Read-only inspection: All {@code GET /api/**} open to {@code SUPER_ADMIN}, {@code ADMIN}, {@code ACCOUNTANT}, {@code OPERATOR}, {@code VIEWER}.</li>
 *       <li>Commerce & Ledgers: {@code /api/payments/**}, {@code /api/expenses/**}, {@code /api/salaries/**}, {@code /api/invoices/**} strictly restricted to finance staff.</li>
 *       <li>Factory Shopfloor: {@code /api/production/**}, {@code /api/machines/**}, {@code /api/inventory/**} assigned to operators and plant admins.</li>
 *       <li>Master Control: {@code /api/admin/**}, {@code /api/users/**}, {@code /api/audit-logs/**} locked down to {@code SUPER_ADMIN}.</li>
 *     </ul>
 *   </li>
 *   <li><b>Hardened Browser Security Headers:</b> Enforces 2-year HSTS with preload, X-Frame-Options DENY against clickjacking,
 *       Strict Content Security Policy (CSP) supporting Razorpay checkout and WebSockets, and restricted Permissions-Policy.</li>
 *   <li><b>Cross-Origin Resource Sharing (CORS):</b> Whitelists trusted dev origins (ports 4200, 4201, 4300, 8081) and production/UAT SSL domains.</li>
 * </ul>
 *
 * @author Futane Agro Core Architecture Team
 */
@Configuration
@EnableWebSecurity
@EnableMethodSecurity(prePostEnabled = true, securedEnabled = true)
public class SecurityConfig {

    @Autowired
    private JwtRequestFilter jwtRequestFilter;

    @org.springframework.beans.factory.annotation.Value("${app.cors.allowed-origins:http://localhost:4300,http://127.0.0.1:4300}")
    private String corsAllowedOrigins;

    @org.springframework.beans.factory.annotation.Value("${app.security.argon2.salt-length:16}")
    private int argon2SaltLength;

    @org.springframework.beans.factory.annotation.Value("${app.security.argon2.hash-length:32}")
    private int argon2HashLength;

    @org.springframework.beans.factory.annotation.Value("${app.security.argon2.parallelism:1}")
    private int argon2Parallelism;

    // OWASP minimum for Argon2id (t=2, p=1) — safe for 8 GB RAM dev laptops (-Xmx512m)
    @org.springframework.beans.factory.annotation.Value("${app.security.argon2.memory-kib:19456}")
    private int argon2MemoryKiB;

    @org.springframework.beans.factory.annotation.Value("${app.security.argon2.iterations:2}")
    private int argon2Iterations;

    /**
     * Zero-downtime Argon2id password encoder that seamlessly verifies legacy BCrypt hashes
     * and flags them for transparent upgrade on next successful login.
     */
    @Bean
    public PasswordEncoder passwordEncoder() {
        return new UpgradingPasswordEncoder(
            argon2SaltLength,
            argon2HashLength,
            argon2Parallelism,
            argon2MemoryKiB,
            argon2Iterations
        );
    }

    /**
     * Exposes Spring's {@link AuthenticationManager} for programmatic credential validation in {@link AuthController}.
     */
    @Bean
    public AuthenticationManager authenticationManager(AuthenticationConfiguration authenticationConfiguration) throws Exception {
        return authenticationConfiguration.getAuthenticationManager();
    }

    /**
     * Builds and registers the primary {@link SecurityFilterChain} bean.
     */
    @Bean
    public SecurityFilterChain filterChain(HttpSecurity http) throws Exception {
        http.cors().and().csrf().disable()
            .authorizeRequests()
            .antMatchers("/api/users/login", "/api/users/login/verify", "/api/users/verify-session", "/api/users/refresh-token", "/api/users/register").permitAll()
            .antMatchers("/ws-erp/**", "/ws-erp").permitAll()
            .antMatchers("/api/webhooks/razorpay").permitAll()
            .antMatchers(HttpMethod.GET, "/api/uploads/branding/**").permitAll()
            .antMatchers(HttpMethod.GET, "/api/uploads/**").hasAnyRole("SUPER_ADMIN", "ADMIN", "MANAGER", "ACCOUNTANT", "OPERATOR", "VIEWER")
            .antMatchers(HttpMethod.POST, "/api/uploads/**").hasAnyRole("SUPER_ADMIN", "ADMIN", "MANAGER", "ACCOUNTANT", "OPERATOR")
            .antMatchers("/api/health").permitAll()
            .antMatchers("/api/v1/storefront/**").permitAll()
            .antMatchers("/api/erp/web-orders/**").hasAnyRole("SUPER_ADMIN", "ADMIN", "MANAGER", "ACCOUNTANT", "OPERATOR")

            // ── SECURITY: Dev endpoints strictly restricted to SUPER_ADMIN in non-prod environments ──
            .antMatchers("/api/dev/**").hasRole("SUPER_ADMIN")

            // ── SECURITY: Actuator — only health, info & prometheus are public; rest require SUPER_ADMIN ──
            .antMatchers("/actuator/health", "/actuator/info", "/actuator/prometheus").permitAll()
            .antMatchers("/actuator/**").hasRole("SUPER_ADMIN")

            // Administrative Endpoints — Public GET branding, features & maintenance status; read company & custom fields; rest strictly SUPER_ADMIN
            .antMatchers(HttpMethod.GET, "/api/admin/branding", "/api/admin/features", "/api/system/maintenance").permitAll()
            .antMatchers(HttpMethod.GET, "/api/admin/billing/companies", "/api/admin/custom-fields/**").hasAnyRole("SUPER_ADMIN", "ADMIN", "MANAGER", "ACCOUNTANT", "OPERATOR", "VIEWER")
            .antMatchers("/api/admin/**").hasRole("SUPER_ADMIN")
            // Self-service MFA verification during login (protected by signed preAuthToken + rate limit)
            .antMatchers(HttpMethod.POST, "/api/users/mfa/verify-firebase-otp", "/api/users/mfa/verify-recovery-code").permitAll()
            // Self-service user & MFA management actions open to all authenticated roles
            .antMatchers("/api/users/mfa/status", "/api/users/mfa/enroll", "/api/users/mfa/disable", "/api/users/mfa/regenerate-recovery-codes").authenticated()
            .antMatchers("/api/users/logout", "/api/users/change-password").authenticated()
            .antMatchers("/api/users/**").hasRole("SUPER_ADMIN")
            .antMatchers(HttpMethod.GET, "/api/settings/**").hasAnyRole("SUPER_ADMIN", "ADMIN", "MANAGER", "ACCOUNTANT", "OPERATOR", "VIEWER")
            .antMatchers("/api/settings/**").hasRole("SUPER_ADMIN")
            .antMatchers("/api/audit-logs/**").hasRole("SUPER_ADMIN")
            // Problem reporting: any authenticated role can submit; only SUPER_ADMIN can triage/view all
            .antMatchers(HttpMethod.POST, "/api/feedback").hasAnyRole("SUPER_ADMIN", "ADMIN", "MANAGER", "ACCOUNTANT", "OPERATOR", "VIEWER")
            .antMatchers("/api/feedback/**").hasRole("SUPER_ADMIN")
            // Privacy-friendly adoption analytics: all roles can post minimal events; only SUPER_ADMIN can view/toggle
            .antMatchers("/api/adoption/events", "/api/adoption/status").hasAnyRole("SUPER_ADMIN", "ADMIN", "MANAGER", "ACCOUNTANT", "OPERATOR", "VIEWER")
            .antMatchers("/api/admin/adoption/**").hasRole("SUPER_ADMIN")

            // Role-restricted HR & Salary read/write access (OPERATOR & VIEWER denied)
            .antMatchers("/api/employees/**", "/api/salaries/**").hasAnyRole("SUPER_ADMIN", "ADMIN", "MANAGER", "ACCOUNTANT")
            .antMatchers("/api/admin/privacy/**").hasRole("SUPER_ADMIN")

            // Read-only (GET) allowed to all authenticated roles
            .antMatchers(HttpMethod.GET, "/api/**").hasAnyRole("SUPER_ADMIN", "ADMIN", "MANAGER", "ACCOUNTANT", "OPERATOR", "VIEWER")

            // Role-specific write permissions
            .antMatchers("/api/payments/**", "/api/expenses/**").hasAnyRole("SUPER_ADMIN", "ADMIN", "MANAGER", "ACCOUNTANT")
            .antMatchers("/api/salaries/**").hasAnyRole("SUPER_ADMIN", "ADMIN", "MANAGER", "ACCOUNTANT")
            .antMatchers("/api/sales/**", "/api/parties/**", "/api/invoices/**", "/api/vendors/**", "/api/bank/**").hasAnyRole("SUPER_ADMIN", "ADMIN", "MANAGER", "ACCOUNTANT")
            .antMatchers("/api/ppd/**", "/api/ppm/**", "/api/inventory/**", "/api/raw-materials/**").hasAnyRole("SUPER_ADMIN", "ADMIN", "MANAGER", "OPERATOR")
            .antMatchers("/api/production/**", "/api/machines/**", "/api/dispatch/**", "/api/transports/**", "/api/drivers/**").hasAnyRole("SUPER_ADMIN", "ADMIN", "MANAGER", "OPERATOR")
            .antMatchers("/api/data-import/**").hasAnyRole("SUPER_ADMIN", "ADMIN")
            .antMatchers("/api/adk/**", "/api/ai/**").hasAnyRole("SUPER_ADMIN", "ADMIN", "MANAGER", "ACCOUNTANT", "OPERATOR", "VIEWER")

            .anyRequest().hasAnyRole("SUPER_ADMIN", "ADMIN")
            .and()
            .sessionManagement().sessionCreationPolicy(SessionCreationPolicy.STATELESS);

        http.addFilterBefore(jwtRequestFilter, UsernamePasswordAuthenticationFilter.class);

        http.headers()
            // Prevent clickjacking
            .frameOptions().deny()
            // Prevent MIME sniffing
            .contentTypeOptions().and()
            // HSTS — 2 years, subdomains, preload list (applied unconditionally across proxy/app servers)
            .httpStrictTransportSecurity()
                .requestMatcher(AnyRequestMatcher.INSTANCE)
                .includeSubDomains(true)
                .maxAgeInSeconds(63072000)
                .preload(true)
            .and()
            // Referrer policy
            .referrerPolicy(ReferrerPolicyHeaderWriter.ReferrerPolicy.STRICT_ORIGIN_WHEN_CROSS_ORIGIN).and()
            // Content Security Policy — hardened (no unsafe-eval, frame-ancestors none, supports Razorpay, PowerBI & WebSockets)
            .addHeaderWriter(new StaticHeadersWriter(
                "Content-Security-Policy",
                "default-src 'self'; " +
                "script-src 'self' 'unsafe-inline' https://checkout.razorpay.com https://cdn.razorpay.com; " +
                "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; " +
                "font-src 'self' https://fonts.gstatic.com; " +
                "frame-src 'self' https://api.razorpay.com https://checkout.razorpay.com https://app.powerbi.com https://*.powerbi.com; " +
                "frame-ancestors 'none'; " +
                "img-src 'self' data: blob:; " +
                "connect-src 'self' https://api.razorpay.com ws: wss:; " +
                "object-src 'none'; " +
                "base-uri 'self'; " +
                "form-action 'self';"
            ))
            // Permissions Policy — restrict browser features
            .addHeaderWriter(new StaticHeadersWriter(
                "Permissions-Policy",
                "camera=(), microphone=(), geolocation=(), payment=(self), usb=(), fullscreen=(self)"
            ))
            // Anti-tamper & Cross-Domain security headers
            .addHeaderWriter(new StaticHeadersWriter("X-XSS-Protection", "1; mode=block"))
            .addHeaderWriter(new StaticHeadersWriter("X-Permitted-Cross-Domain-Policies", "none"))
            .addHeaderWriter(new StaticHeadersWriter("X-Download-Options", "noopen"))
            // Cross-Origin policies
            .addHeaderWriter(new StaticHeadersWriter("Cross-Origin-Opener-Policy", "same-origin"))
            .addHeaderWriter(new StaticHeadersWriter("Cross-Origin-Resource-Policy", "same-site"))
            // Standard API cache control (preserves custom Cache-Control on public assets)
            .cacheControl();

        return http.build();
    }

    @Bean
    public CorsConfigurationSource corsConfigurationSource() {
        CorsConfiguration configuration = new CorsConfiguration();
        java.util.List<String> origins = Arrays.stream(corsAllowedOrigins.split(","))
            .map(String::trim)
            .filter(s -> !s.isEmpty())
            .collect(java.util.stream.Collectors.toList());
        configuration.setAllowedOrigins(origins);
        configuration.setAllowedMethods(Arrays.asList("GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"));
        configuration.setAllowedHeaders(Arrays.asList(
            "Authorization", "Cache-Control", "Content-Type", "X-Razorpay-Signature",
            "Accept", "Origin", "X-Requested-With", "Idempotency-Key", "X-Idempotency-Key",
            "If-None-Match", "X-Request-Timestamp", "X-Correlation-ID"
        ));
        configuration.setExposedHeaders(Arrays.asList(
            "Authorization", "Content-Disposition", "ETag", "Server-Timing",
            "X-Gateway-Latency", "X-Gateway-Cache", "X-Idempotency-Status", "Retry-After"
        ));
        configuration.setAllowCredentials(true);
        configuration.setMaxAge(86400L); // Cache preflight OPTIONS for 24 hours
        UrlBasedCorsConfigurationSource source = new UrlBasedCorsConfigurationSource();
        source.registerCorsConfiguration("/**", configuration);
        return source;
    }
}
