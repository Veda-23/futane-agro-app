import fs from 'fs';

let content = fs.readFileSync('backend/src/main/java/com/futaneagro/controller/DashboardController.java', 'utf8');

content = content.replace(
    /@Cacheable\(value = "dashboard_stats", key = "[^"]+"\)/,
    '@Cacheable(value = "dashboard_stats", key = "T(org.springframework.security.core.context.SecurityContextHolder).getContext().getAuthentication() != null ? T(org.springframework.security.core.context.SecurityContextHolder).getContext().getAuthentication().getName() : \'anon\'")'
);

content = content.replace(
    /@Cacheable\(value = "dashboard_charts", key = "[^"]+"\)/,
    '@Cacheable(value = "dashboard_charts", key = "T(org.springframework.security.core.context.SecurityContextHolder).getContext().getAuthentication() != null ? T(org.springframework.security.core.context.SecurityContextHolder).getContext().getAuthentication().getName() : \'anon\'")'
);

fs.writeFileSync('backend/src/main/java/com/futaneagro/controller/DashboardController.java', content);
console.log('Fixed cache keys in DashboardController.java');
