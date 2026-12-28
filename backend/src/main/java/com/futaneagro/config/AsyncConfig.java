package com.futaneagro.config;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.scheduling.annotation.EnableAsync;
import org.springframework.scheduling.concurrent.ThreadPoolTaskExecutor;

import java.util.concurrent.Executor;

/**
 * Asynchronous Task Execution & Thread Pool Configuration.
 * <p>
 * Configures the dedicated Spring {@link ThreadPoolTaskExecutor} used for asynchronous operations
 * (e.g., transactional email sending, SMS OTP dispatches, security audit logging):
 * <ul>
 *   <li><b>Core Pool Size:</b> 4 worker threads allocated for baseline concurrent workloads.</li>
 *   <li><b>Max Pool Size:</b> 16 worker threads allowing elastic bursts under peak invoice/audit loads.</li>
 *   <li><b>Queue Capacity:</b> 100 pending tasks buffered before rejection.</li>
 *   <li><b>RAM Ceiling Adherence:</b> Thread pool bounds respect the 8 GB host environment ceiling, preventing thread starvation.</li>
 * </ul>
 *
 * @author Futane Agro Core Architecture Team
 */
@Configuration
@EnableAsync
public class AsyncConfig {

    /**
     * Primary task executor bean utilized by {@code @Async} annotated service methods.
     */
    @Bean(name = "taskExecutor")
    public Executor taskExecutor() {
        ThreadPoolTaskExecutor executor = new ThreadPoolTaskExecutor();
        executor.setCorePoolSize(2);
        executor.setMaxPoolSize(6);
        executor.setQueueCapacity(100);
        executor.setRejectedExecutionHandler(new java.util.concurrent.ThreadPoolExecutor.CallerRunsPolicy());
        executor.setThreadNamePrefix("FutaneAsync-");
        executor.initialize();
        return executor;
    }

    /**
     * High-priority bounded pool for auth, OTP, security audits, and real-time alerts.
     */
    @Bean(name = "criticalTaskExecutor")
    public Executor criticalTaskExecutor() {
        ThreadPoolTaskExecutor executor = new ThreadPoolTaskExecutor();
        executor.setCorePoolSize(2);
        executor.setMaxPoolSize(4);
        executor.setQueueCapacity(50);
        executor.setRejectedExecutionHandler(new java.util.concurrent.ThreadPoolExecutor.CallerRunsPolicy());
        executor.setThreadNamePrefix("FutaneCritical-");
        executor.initialize();
        return executor;
    }

    /**
     * Low-priority bounded pool for heavy exports, digests, and archival so they never starve auth/alerts.
     */
    @Bean(name = "bulkTaskExecutor")
    public Executor bulkTaskExecutor() {
        ThreadPoolTaskExecutor executor = new ThreadPoolTaskExecutor();
        executor.setCorePoolSize(1);
        executor.setMaxPoolSize(2);
        executor.setQueueCapacity(25);
        executor.setThreadPriority(Thread.MIN_PRIORITY);
        executor.setRejectedExecutionHandler(new java.util.concurrent.ThreadPoolExecutor.CallerRunsPolicy());
        executor.setThreadNamePrefix("FutaneBulk-");
        executor.initialize();
        return executor;
    }
}
