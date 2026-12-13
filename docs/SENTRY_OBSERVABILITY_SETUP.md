# Sentry Observability & Error Tracking Setup
**Futane Agro ERP — Clustered APM & Error Monitoring**

This specification provides the integration instructions for Sentry across both Angular 17 and Spring Boot (profiles `lite` and `scale`).

---

## 1. Spring Boot Integration

### Dependency in `pom.xml` (Optional under `scale` profile)
```xml
<dependency>
    <groupId>io.sentry</groupId>
    <artifactId>sentry-spring-boot-starter</artifactId>
    <version>7.8.0</version>
</dependency>
```

### Configuration (`application-scale.properties`)
```properties
sentry.dsn=${SENTRY_DSN:}
sentry.traces-sample-rate=0.2
sentry.environment=${SPRING_PROFILES_ACTIVE:uat}
sentry.send-default-pii=false
```

### MDC Correlation ID Logging
The implemented `RequestTimingFilter` automatically populates SLF4J MDC with `correlationId` (`X-Correlation-ID`). Sentry captures this tag on every uncaught exception.

---

## 2. Angular 17 Frontend Integration

### Initialization in `main.ts`
```typescript
import * as Sentry from "@sentry/angular-ivy";

if (environment.production) {
  Sentry.init({
    dsn: environment.sentryDsn,
    integrations: [
      Sentry.browserTracingIntegration(),
      Sentry.replayIntegration(),
    ],
    tracesSampleRate: 0.1,
    tracePropagationTargets: ["localhost", /^\/api/],
  });
}
```

### Global ErrorHandler (`app.module.ts`)
```typescript
{
  provide: ErrorHandler,
  useValue: Sentry.createErrorHandler({
    showDialog: false,
  }),
}
```
