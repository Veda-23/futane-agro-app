package com.futaneagro.config;

import org.springframework.context.annotation.Configuration;
import org.springframework.messaging.simp.config.MessageBrokerRegistry;
import org.springframework.web.socket.config.annotation.EnableWebSocketMessageBroker;
import org.springframework.web.socket.config.annotation.StompEndpointRegistry;
import org.springframework.web.socket.config.annotation.WebSocketMessageBrokerConfigurer;

/**
 * WebSocket & STOMP Message Broker Configuration.
 * <p>
 * Configures the real-time bidirectional messaging pipeline:
 * <ul>
 *   <li><b>In-Memory Message Broker:</b> Enables {@code /topic} destination prefix for multi-client broadcasting.</li>
 *   <li><b>Application Prefixes:</b> Directs incoming client messages prefixed with {@code /app} to annotated {@code @MessageMapping} controllers.</li>
 *   <li><b>STOMP Endpoint:</b> Registers {@code /ws-erp} with SockJS fallback support to ensure compatibility
 *       across restricted enterprise corporate proxies and legacy browsers.</li>
 * </ul>
 *
 * @author Futane Agro Core Architecture Team
 */
@Configuration
@EnableWebSocketMessageBroker
public class WebSocketConfig implements WebSocketMessageBrokerConfigurer {

    @org.springframework.beans.factory.annotation.Value("${app.cors.allowed-origins:http://localhost:4300,http://127.0.0.1:4300}")
    private String corsAllowedOrigins;

    @org.springframework.beans.factory.annotation.Value("${app.websocket.broker.type:simple}")
    private String brokerType;

    @org.springframework.beans.factory.annotation.Value("${app.websocket.relay.host:localhost}")
    private String relayHost;

    @org.springframework.beans.factory.annotation.Value("${app.websocket.relay.port:61613}")
    private int relayPort;

    @org.springframework.beans.factory.annotation.Value("${app.websocket.relay.client-login:guest}")
    private String clientLogin;

    @org.springframework.beans.factory.annotation.Value("${app.websocket.relay.client-passcode:guest}")
    private String clientPasscode;

    /**
     * Configures the simple in-memory message broker or external STOMP relay destinations.
     */
    @Override
    public void configureMessageBroker(MessageBrokerRegistry config) {
        if ("relay".equalsIgnoreCase(brokerType)) {
            config.enableStompBrokerRelay("/topic")
                    .setRelayHost(relayHost)
                    .setRelayPort(relayPort)
                    .setClientLogin(clientLogin)
                    .setClientPasscode(clientPasscode)
                    .setSystemLogin(clientLogin)
                    .setSystemPasscode(clientPasscode);
        } else {
            config.enableSimpleBroker("/topic");
        }
        config.setApplicationDestinationPrefixes("/app");
    }

    /**
     * Registers the public WebSocket endpoint supporting STOMP handshake and SockJS fallback.
     */
    @Override
    public void registerStompEndpoints(StompEndpointRegistry registry) {
        String[] allowedOrigins = java.util.Arrays.stream(corsAllowedOrigins.split(","))
                .map(String::trim)
                .filter(s -> !s.isEmpty())
                .toArray(String[]::new);
        registry.addEndpoint("/ws-erp")
                .setAllowedOriginPatterns(allowedOrigins)
                .withSockJS();
    }
}
