package com.futaneagro.contract;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.futaneagro.dto.StorefrontOrderRequest;
import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.*;

/**
 * Lightweight API Contract Tests verifying JSON field stability
 * for public storefront payloads without requiring a running database.
 */
class ApiContractTest {

    private final ObjectMapper mapper = new ObjectMapper();

    @Test
    void storefrontOrderRequestAcceptsCoreAndHoneypotFields() throws Exception {
        String json = "{"
                + "\"customerName\":\"Ramesh Patil\","
                + "\"customerMobile\":\"9876543210\","
                + "\"city\":\"Pune\","
                + "\"paymentMethod\":\"COD\","
                + "\"website\":\"\","
                + "\"items\":[{\"crateType\":\"Mango Box\",\"quantity\":100}]"
                + "}";

        StorefrontOrderRequest req = mapper.readValue(json, StorefrontOrderRequest.class);
        assertEquals("Ramesh Patil", req.getCustomerName());
        assertEquals("9876543210", req.getCustomerMobile());
        assertEquals("Pune", req.getCity());
        assertEquals("COD", req.getPaymentMethod());
        assertEquals("", req.getWebsite());
        assertNotNull(req.getItems());
        assertEquals(1, req.getItems().size());
        assertEquals("Mango Box", req.getItems().get(0).getCrateType());
        assertEquals(100, req.getItems().get(0).getQuantity());
    }

    @Test
    void storefrontOrderRequestSerializesExpectedKeys() throws Exception {
        StorefrontOrderRequest req = new StorefrontOrderRequest();
        req.setCustomerName("Futane Buyer");
        req.setCustomerMobile("9123456789");

        JsonNode tree = mapper.readTree(mapper.writeValueAsString(req));
        assertTrue(tree.has("customerName"));
        assertTrue(tree.has("customerMobile"));
        assertTrue(tree.has("website"));
        assertTrue(tree.has("items"));
    }
}
