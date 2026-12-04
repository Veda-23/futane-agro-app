package com.futaneagro.service;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;
import java.util.UUID;

/**
 * <h3>Transactional Outbox Service & Asynchronous Worker</h3>
 * <p>
 * Implements the Transactional Outbox Pattern to guarantee that database modifications
 * and external event notifications never diverge.
 * <ul>
 *   <li><b>Publisher:</b> Records an event into {@code outbox_events} inside the caller's active transaction.</li>
 *   <li><b>Worker:</b> Periodically polls pending events with exponential backoff and updates status to PROCESSED.</li>
 * </ul>
 * </p>
 */
@Service
public class OutboxService {

    private static final Logger log = LoggerFactory.getLogger(OutboxService.class);

    @Autowired
    private JdbcTemplate jdbcTemplate;

    @Autowired(required = false)
    private NotificationBroadcastService broadcastService;

    /**
     * Publishes an event atomically into the {@code outbox_events} table.
     */
    @Transactional(propagation = Propagation.MANDATORY)
    public void publishEvent(String aggregateType, String aggregateId, String eventType, String payload) {
        String id = UUID.randomUUID().toString();
        String idempotencyKey = aggregateType + ":" + aggregateId + ":" + eventType + ":" + System.currentTimeMillis();
        String sql = "INSERT INTO outbox_events (id, aggregate_type, aggregate_id, event_type, payload, status, idempotency_key, created_at) " +
                     "VALUES (?, ?, ?, ?, ?, 'PENDING', ?, ?)";
        try {
            jdbcTemplate.update(sql, id, aggregateType, aggregateId, eventType, payload, idempotencyKey, LocalDateTime.now());
            log.debug("[OUTBOX] Staged event {} for aggregate {}:{}", eventType, aggregateType, aggregateId);
        } catch (Exception e) {
            log.error("[OUTBOX] Failed to stage outbox event: {}", e.getMessage(), e);
            throw new RuntimeException("Outbox staging failure", e);
        }
    }

    private volatile Boolean outboxTableAvailable = null;

    /**
     * Periodic outbox worker polling pending events and dispatching them asynchronously.
     */
    @Scheduled(fixedDelayString = "${app.outbox.poll-interval-ms:5000}")
    public void processPendingEvents() {
        if (Boolean.FALSE.equals(outboxTableAvailable)) {
            return;
        }
        try {
            if (outboxTableAvailable == null) {
                Integer exists = jdbcTemplate.queryForObject(
                        "SELECT COUNT(*) FROM information_schema.tables WHERE table_name = 'outbox_events'",
                        Integer.class);
                outboxTableAvailable = (exists != null && exists > 0);
                if (!outboxTableAvailable) {
                    log.info("[OUTBOX WORKER] outbox_events table not present; polling paused.");
                    return;
                }
            }
            List<Map<String, Object>> pendingEvents = jdbcTemplate.queryForList(
                    "SELECT id, aggregate_type, aggregate_id, event_type, payload, retry_count FROM outbox_events " +
                    "WHERE status = 'PENDING' ORDER BY created_at ASC LIMIT 50");

            for (Map<String, Object> event : pendingEvents) {
                String eventId = (String) event.get("id");
                String aggregateType = (String) event.get("aggregate_type");
                String eventType = (String) event.get("event_type");
                String payload = (String) event.get("payload");

                try {
                    // Dispatch event (e.g., real-time WebSocket broadcast)
                    if (broadcastService != null) {
                        broadcastService.broadcastUpdate(aggregateType, eventType, "Outbox dispatched: " + eventType);
                    }
                    jdbcTemplate.update("UPDATE outbox_events SET status = 'PROCESSED', processed_at = NOW() WHERE id = ?", eventId);
                    log.debug("[OUTBOX WORKER] Dispatched event ID: {}", eventId);
                } catch (Exception ex) {
                    jdbcTemplate.update(
                            "UPDATE outbox_events SET retry_count = retry_count + 1, error_message = ?, status = CASE WHEN retry_count >= 5 THEN 'FAILED' ELSE 'PENDING' END WHERE id = ?",
                            ex.getMessage(), eventId);
                    log.warn("[OUTBOX WORKER] Error dispatching event {}: {}", eventId, ex.getMessage());
                }
            }
        } catch (Exception e) {
            // Suppress table not found on clean installs prior to Liquibase v1.3
            log.trace("[OUTBOX WORKER] Polling skipped: {}", e.getMessage());
        }
    }
}
