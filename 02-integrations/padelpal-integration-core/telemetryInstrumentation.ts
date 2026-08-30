/**
 * PadelPal - Telemetry & Distributed Error Monitoring (Sentry Integration)
 * Author: Ahmed Mahran
 * Purpose: Captures edge/client runtime exceptions and attaches diagnostic breadcrumbs.
 */

import * as Sentry from '@sentry/nextjs';

export function initializeTelemetry() {
  Sentry.init({
    dsn: process.env.NEXT_PUBLIC_SENTRY_DSN,
    tracesSampleRate: process.env.NODE_ENV === 'production' ? 0.2 : 1.0,
    environment: process.env.NODE_ENV || 'development',
    beforeSend(event, hint) {
      // Data scrub: Strip any sensitive payment tokens or credentials prior to transmission
      if (event.request && event.request.data) {
        try {
          const parsed = JSON.parse(event.request.data);
          delete parsed.cardNumber;
          delete parsed.cvv;
          delete parsed.password;
          delete parsed.pin;
          event.request.data = JSON.stringify(parsed);
        } catch {
          // Non-JSON payload, leave as is
        }
      }
      return event;
    },
  });
}

/**
 * Custom error reporter with structured integration context
 */
export function logIntegrationIncident(
  serviceName: string,
  action: string,
  error: Error,
  contextData: Record<string, any>
) {
  Sentry.withScope((scope) => {
    scope.setTag('integration.service', serviceName);
    scope.setTag('integration.action', action);
    scope.setContext('integration_context', contextData);
    scope.setLevel('error');
    Sentry.captureException(error);
  });
}
