package com.futaneagro.config;

import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.cache.CacheManager;
import org.springframework.cache.annotation.EnableCaching;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.data.redis.cache.RedisCacheConfiguration;
import org.springframework.data.redis.cache.RedisCacheManager;
import org.springframework.data.redis.connection.RedisConnectionFactory;
import org.springframework.data.redis.serializer.GenericJackson2JsonRedisSerializer;
import org.springframework.data.redis.serializer.RedisSerializationContext;
import org.springframework.data.redis.serializer.StringRedisSerializer;

import java.time.Duration;
import java.util.HashMap;
import java.util.Map;

/**
 * Redis-backed distributed CacheManager activated ONLY when {@code spring.cache.type=redis}
 * (e.g. {@code scale} or {@code prod,scale} profiles).
 *
 * Keeps Caffeine as the zero-overhead default on 8 GB RAM dev laptops ({@code lite} profile).
 * Uses JSON value serialization, key prefixes, null-value suppression, and per-cache TTLs
 * aligned with {@link CacheConfig}.
 */
@Configuration
@EnableCaching
@ConditionalOnProperty(name = "spring.cache.type", havingValue = "redis")
public class RedisCacheConfig {

    private static final String KEY_PREFIX = "futane-erp::";

    @Bean
    public CacheManager redisCacheManager(RedisConnectionFactory connectionFactory) {
        RedisCacheConfiguration defaultConfig = RedisCacheConfiguration.defaultCacheConfig()
                .entryTtl(Duration.ofMinutes(30))
                .disableCachingNullValues()
                .prefixCacheNameWith(KEY_PREFIX)
                .serializeKeysWith(RedisSerializationContext.SerializationPair.fromSerializer(new StringRedisSerializer()))
                .serializeValuesWith(RedisSerializationContext.SerializationPair.fromSerializer(new GenericJackson2JsonRedisSerializer()));

        // Short TTL for real-time dashboard KPIs and charts (matches Caffeine config)
        RedisCacheConfiguration dashboardConfig = defaultConfig.entryTtl(Duration.ofSeconds(180));

        Map<String, RedisCacheConfiguration> perCacheConfigs = new HashMap<>();
        perCacheConfigs.put("dashboard_stats", dashboardConfig);
        perCacheConfigs.put("dashboard_charts", dashboardConfig);
        perCacheConfigs.put("storefront_catalog", defaultConfig.entryTtl(Duration.ofSeconds(300)));

        return RedisCacheManager.builder(connectionFactory)
                .cacheDefaults(defaultConfig)
                .withInitialCacheConfigurations(perCacheConfigs)
                .enableStatistics()
                .build();
    }
}
