package com.futaneagro.config;

import org.springframework.boot.web.servlet.FilterRegistrationBean;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.core.Ordered;
import org.springframework.web.filter.ShallowEtagHeaderFilter;

/**
 * Selective HTTP ETag support for small, read-heavy master/config GET endpoints.
 * Returns {@code 304 Not Modified} when the client's {@code If-None-Match} matches,
 * saving bandwidth without buffering large PDF/Excel exports, uploads, or WebSockets.
 *
 * {@code ETag} and {@code If-None-Match} are already configured in {@link SecurityConfig} CORS.
 */
@Configuration
public class EtagConfig {

    @Bean
    public FilterRegistrationBean<ShallowEtagHeaderFilter> shallowEtagHeaderFilter() {
        FilterRegistrationBean<ShallowEtagHeaderFilter> registration =
                new FilterRegistrationBean<>(new ShallowEtagHeaderFilter());
        registration.addUrlPatterns(
                "/api/admin/branding",
                "/api/admin/features",
                "/api/admin/custom-fields/*",
                "/api/settings/*",
                "/api/v1/storefront/catalog"
        );
        registration.setName("shallowEtagHeaderFilter");
        registration.setOrder(Ordered.LOWEST_PRECEDENCE - 10);
        return registration;
    }
}
