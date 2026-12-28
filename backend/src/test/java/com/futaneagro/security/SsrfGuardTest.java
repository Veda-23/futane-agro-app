package com.futaneagro.security;

import org.junit.jupiter.api.Test;

import java.net.InetAddress;

import static org.junit.jupiter.api.Assertions.*;

class SsrfGuardTest {

    @Test
    void blocksNonHttpSchemesAndLocalhost() {
        assertFalse(SsrfGuard.isSafeExternalUrl(null));
        assertFalse(SsrfGuard.isSafeExternalUrl(""));
        assertFalse(SsrfGuard.isSafeExternalUrl("file:///etc/passwd"));
        assertFalse(SsrfGuard.isSafeExternalUrl("ftp://example.com/file"));
        assertFalse(SsrfGuard.isSafeExternalUrl("http://localhost:8080/actuator/health"));
        assertFalse(SsrfGuard.isSafeExternalUrl("http://127.0.0.1:8081/api/health"));
        assertFalse(SsrfGuard.isSafeExternalUrl("http://169.254.169.254/latest/meta-data/"));
    }

    @Test
    void blocksPrivateAndMetadataIps() throws Exception {
        assertTrue(SsrfGuard.isBlockedAddress(InetAddress.getByName("127.0.0.1")));
        assertTrue(SsrfGuard.isBlockedAddress(InetAddress.getByName("10.0.0.5")));
        assertTrue(SsrfGuard.isBlockedAddress(InetAddress.getByName("172.16.10.2")));
        assertTrue(SsrfGuard.isBlockedAddress(InetAddress.getByName("192.168.1.1")));
        assertTrue(SsrfGuard.isBlockedAddress(InetAddress.getByName("169.254.169.254")));
        assertTrue(SsrfGuard.isBlockedAddress(InetAddress.getByName("100.64.0.1")));
        assertTrue(SsrfGuard.isBlockedAddress(InetAddress.getByName("::1")));
        assertTrue(SsrfGuard.isBlockedAddress(InetAddress.getByName("fc00::1")));
    }

    @Test
    void allowsPublicIp() throws Exception {
        assertFalse(SsrfGuard.isBlockedAddress(InetAddress.getByName("93.184.216.34")));
    }
}
