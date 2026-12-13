# ADR-002: Caffeine (`lite`) and Redis (`scale`) Caching

- **Status:** Accepted
- **Context:** The system runs both on an 8 GB RAM Windows laptop (`lite`) and in multi-node clustered deployments (`scale`).
- **Decision:** Use **Caffeine** in-process caching in `lite` (zero external daemon overhead) and **Redis** L2 cache + distributed token blacklist in `scale`.
- **Consequences:** Single-laptop pilots stay under 1.5 GB total app RAM with zero Redis setup, while `scale` nodes share cache invalidation and JWT revocation state consistently.
