package com.futaneagro.config;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.scheduling.annotation.EnableScheduling;

import javax.sql.DataSource;
import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.Timestamp;
import java.time.Instant;

/**
 * Enterprise Clustered Scheduling Configuration.
 * <p>
 * Ensures scheduled maintenance, database archiving, and notification digests
 * execute exactly once across multi-instance clusters via database-level distributed locking.
 * </p>
 *
 * @author Futane Agro Core Architecture Team
 */
@Configuration
@EnableScheduling
public class SchedulingConfig {

    private static final Logger log = LoggerFactory.getLogger(SchedulingConfig.class);

    @Bean
    @ConditionalOnProperty(name = "app.shedlock.enabled", havingValue = "true")
    public DistributedLockService distributedLockService(DataSource dataSource) {
        log.info("[SHEDLOCK] Distributed lock manager activated for multi-instance cluster.");
        return new DistributedLockService(dataSource);
    }

    public static class DistributedLockService {
        private final DataSource dataSource;

        public DistributedLockService(DataSource dataSource) {
            this.dataSource = dataSource;
        }

        /**
         * Attempts to acquire an atomic distributed lock on the specified lockName.
         *
         * @param lockName          Unique key identifying the scheduled task.
         * @param lockAtMostForMs   Maximum duration in milliseconds to hold the lock before automatic release.
         * @return true if lock was acquired by this instance; false if already locked by another peer.
         */
        public boolean acquireLock(String lockName, long lockAtMostForMs) {
            Instant now = Instant.now();
            Instant lockUntil = now.plusMillis(lockAtMostForMs);
            String sql = "INSERT INTO shedlock (name, lock_until, locked_at, locked_by) " +
                         "VALUES (?, ?, ?, ?) " +
                         "ON CONFLICT (name) DO UPDATE " +
                         "SET lock_until = EXCLUDED.lock_until, locked_at = EXCLUDED.locked_at, locked_by = EXCLUDED.locked_by " +
                         "WHERE shedlock.lock_until < ?";
            try (Connection conn = dataSource.getConnection();
                 PreparedStatement ps = conn.prepareStatement(sql)) {
                ps.setString(1, lockName);
                ps.setTimestamp(2, Timestamp.from(lockUntil));
                ps.setTimestamp(3, Timestamp.from(now));
                ps.setString(4, System.getProperty("user.name", "backend-instance"));
                ps.setTimestamp(5, Timestamp.from(now));
                return ps.executeUpdate() > 0;
            } catch (Exception e) {
                log.warn("[SHEDLOCK] Distributed lock acquisition attempt for '{}' returned: {}", lockName, e.getMessage());
                return false;
            }
        }
    }
}
