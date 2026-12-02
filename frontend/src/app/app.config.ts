import { ApplicationConfig, LOCALE_ID } from '@angular/core';
import { registerLocaleData } from '@angular/common';
import localeEnIn from '@angular/common/locales/en-IN';
import { provideRouter } from '@angular/router';
import { provideHttpClient, withInterceptors } from '@angular/common/http';

import { routes } from './app.routes';
import { jwtInterceptor } from './jwt.interceptor';

registerLocaleData(localeEnIn);

/**
 * <h1>Application Configuration Root</h1>
 * <p>
 * Configures the Angular application dependency injection providers.
 * Injects client routing and HTTP client with {@link jwtInterceptor} for bearer token attachment.
 * </p>
 */
export const appConfig: ApplicationConfig = {
  providers: [
    { provide: LOCALE_ID, useValue: 'en-IN' },
    provideRouter(routes),
    provideHttpClient(withInterceptors([jwtInterceptor]))
  ]
};
