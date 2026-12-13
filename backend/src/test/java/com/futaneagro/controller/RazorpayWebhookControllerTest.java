package com.futaneagro.controller;

import com.futaneagro.service.PaymentLinkService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.MockitoAnnotations;
import org.springframework.http.ResponseEntity;
import org.springframework.test.util.ReflectionTestUtils;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.nio.charset.StandardCharsets;
import java.time.Instant;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.Mockito.*;

class RazorpayWebhookControllerTest {

    @Mock
    private PaymentLinkService paymentLinkService;

    @InjectMocks
    private RazorpayWebhookController controller;

    private final String SECRET = "test_webhook_secret_for_unit_test";

    @BeforeEach
    void setUp() {
        MockitoAnnotations.openMocks(this);
        ReflectionTestUtils.setField(controller, "webhookSecret", SECRET);
    }

    private String generateSignature(String payload, String secret) throws Exception {
        Mac mac = Mac.getInstance("HmacSHA256");
        mac.init(new SecretKeySpec(secret.getBytes(StandardCharsets.UTF_8), "HmacSHA256"));
        byte[] hash = mac.doFinal(payload.getBytes(StandardCharsets.UTF_8));
        StringBuilder hex = new StringBuilder();
        for (byte b : hash) hex.append(String.format("%02x", b));
        return hex.toString();
    }

    @Test
    void handleWebhook_ShouldProcessValidSignatureAndFreshTimestamp() throws Exception {
        long nowSec = Instant.now().getEpochSecond();
        String payload = "{\"id\":\"evt_1\",\"created_at\":" + nowSec + ",\"event\":\"payment_link.paid\",\"payload\":{\"payment_link\":{\"entity\":{\"id\":\"plink_123\"}},\"payment\":{\"entity\":{\"id\":\"pay_456\"}}}}";
        String validSignature = generateSignature(payload, SECRET);

        ResponseEntity<String> response = controller.handleWebhook(validSignature, "evt_1", payload);

        assertEquals(200, response.getStatusCodeValue());
        assertEquals("ok", response.getBody());
        verify(paymentLinkService, times(1)).markSaleAsPaid("plink_123", "pay_456");
    }

    @Test
    void handleWebhook_ShouldRejectInvalidSignatureWith401() throws Exception {
        long nowSec = Instant.now().getEpochSecond();
        String payload = "{\"id\":\"evt_2\",\"created_at\":" + nowSec + ",\"event\":\"payment_link.paid\"}";

        ResponseEntity<String> response = controller.handleWebhook("deadbeef", "evt_2", payload);

        assertEquals(401, response.getStatusCodeValue());
        verifyNoInteractions(paymentLinkService);
    }

    @Test
    void handleWebhook_ShouldRejectStaleTimestampReplayWith400() throws Exception {
        long staleSec = Instant.now().getEpochSecond() - 600; // 10 minutes old
        String payload = "{\"id\":\"evt_stale\",\"created_at\":" + staleSec + ",\"event\":\"payment_link.paid\"}";
        String sig = generateSignature(payload, SECRET);

        ResponseEntity<String> response = controller.handleWebhook(sig, "evt_stale", payload);

        assertEquals(400, response.getStatusCodeValue());
        verifyNoInteractions(paymentLinkService);
    }

    @Test
    void handleWebhook_ShouldRejectDuplicateEventReplayWith409() throws Exception {
        long nowSec = Instant.now().getEpochSecond();
        String payload = "{\"id\":\"evt_dup\",\"created_at\":" + nowSec + ",\"event\":\"payment_link.paid\",\"payload\":{\"payment_link\":{\"entity\":{\"id\":\"plink_9\"}},\"payment\":{\"entity\":{\"id\":\"pay_9\"}}}}";
        String sig = generateSignature(payload, SECRET);

        ResponseEntity<String> first = controller.handleWebhook(sig, "evt_dup", payload);
        ResponseEntity<String> replay = controller.handleWebhook(sig, "evt_dup", payload);

        assertEquals(200, first.getStatusCodeValue());
        assertEquals(409, replay.getStatusCodeValue());
        verify(paymentLinkService, times(1)).markSaleAsPaid("plink_9", "pay_9");
    }
}
