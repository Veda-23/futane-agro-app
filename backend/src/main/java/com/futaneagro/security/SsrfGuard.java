package com.futaneagro.security;

import java.net.Inet6Address;
import java.net.InetAddress;
import java.net.URI;

/**
 * SSRF (Server-Side Request Forgery) guard for outbound URLs configured by users or admins.
 * Blocks non-HTTP(S) schemes, localhost/internal domains, AWS/GCP/Azure metadata IPs (169.254.169.254),
 * loopback, link-local, site-local (RFC1918), multicast, and IPv6 ULA (fc00::/7) addresses.
 */
public final class SsrfGuard {

    private SsrfGuard() {}

    public static boolean isSafeExternalUrl(String rawUrl) {
        if (rawUrl == null || rawUrl.isBlank()) {
            return false;
        }
        try {
            URI uri = new URI(rawUrl.trim());
            String scheme = uri.getScheme();
            if (!"https".equalsIgnoreCase(scheme) && !"http".equalsIgnoreCase(scheme)) {
                return false;
            }
            String host = uri.getHost();
            if (host == null || host.isBlank()) {
                return false;
            }
            String lowerHost = host.toLowerCase();
            if (lowerHost.equals("localhost")
                    || lowerHost.endsWith(".localhost")
                    || lowerHost.endsWith(".local")
                    || lowerHost.endsWith(".internal")
                    || lowerHost.equals("169.254.169.254")
                    || lowerHost.equals("metadata.google.internal")) {
                return false;
            }
            InetAddress[] addresses = InetAddress.getAllByName(host);
            if (addresses.length == 0) {
                return false;
            }
            for (InetAddress addr : addresses) {
                if (isBlockedAddress(addr)) {
                    return false;
                }
            }
            return true;
        } catch (Exception e) {
            return false;
        }
    }

    private static boolean isBlockedAddress(InetAddress addr) {
        if (addr.isAnyLocalAddress()
                || addr.isLoopbackAddress()
                || addr.isLinkLocalAddress()
                || addr.isSiteLocalAddress()
                || addr.isMulticastAddress()) {
            return true;
        }
        byte[] raw = addr.getAddress();
        // Block carrier-grade NAT 100.64.0.0/10 and AWS IMDS 169.254.0.0/16 explicitly
        if (raw.length == 4) {
            int b0 = raw[0] & 0xFF;
            int b1 = raw[1] & 0xFF;
            if (b0 == 169 && b1 == 254) return true;
            if (b0 == 100 && (b1 >= 64 && b1 <= 127)) return true;
            if (b0 == 0) return true;
        }
        // Block IPv6 Unique Local Addresses (fc00::/7)
        if (addr instanceof Inet6Address && raw.length == 16) {
            int first = raw[0] & 0xFE;
            if (first == 0xFC) return true;
        }
        return false;
    }
}
