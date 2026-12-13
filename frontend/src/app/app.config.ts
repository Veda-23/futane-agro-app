import { ApplicationConfig, ErrorHandler, LOCALE_ID } from '@angular/core';
import { registerLocaleData } from '@angular/common';
import localeEnIn from '@angular/common/locales/en-IN';
import { provideRouter, withPreloading, PreloadAllModules } from '@angular/router';
import { provideHttpClient, withInterceptors, withFetch } from '@angular/common/http';

import { routes } from './app.routes';
import { jwtInterceptor } from './jwt.interceptor';
import { GlobalErrorHandler } from './services/global-error.handler';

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
    { provide: ErrorHandler, useClass: GlobalErrorHandler },
    provideRouter(routes, withPreloading(PreloadAllModules)),
    provideHttpClient(withInterceptors([jwtInterceptor]), withFetch())
  ]
};
