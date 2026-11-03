import { HttpInterceptorFn } from '@angular/common/http';
import { jwtInterceptor } from '../jwt.interceptor';

/**
 * Legacy Auth Interceptor Adapter.
 * Re-exports the hardened, security-certified {@link jwtInterceptor}
 * to prevent duplicate or conflicting interceptor logic.
 *
 * All HTTP authentication headers, token rotation, and 401 blacklist invalidation
 * are managed exclusively by {@link jwtInterceptor}.
 */
export const authInterceptor: HttpInterceptorFn = jwtInterceptor;
