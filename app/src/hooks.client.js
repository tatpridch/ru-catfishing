import posthog from 'posthog-js';
import { env } from '$env/dynamic/public';
import { dev } from '$app/environment';

// Initialize PostHog once when the app starts in the browser.
// Other modules reach the same instance with `import posthog from 'posthog-js'`.
export async function init() {
  const token = env.PUBLIC_POSTHOG_PROJECT_TOKEN?.trim();
  // Leave the client uninitialized when the token is missing instead of passing an empty key.
  if (!token) {
    if (dev) {
      console.error(
        'PUBLIC_POSTHOG_PROJECT_TOKEN variable required by PostHog is missing or un-configured, this causes events to be silently missed. This error stops appearing once PUBLIC_POSTHOG_PROJECT_TOKEN is configured'
      );
    }
    return;
  }

  posthog.init(token, {
    api_host: env.PUBLIC_POSTHOG_HOST?.trim() || undefined,
    defaults: '2026-08-30',
    capture_exceptions: true,
    // Structured logs via posthog.logger only; console autocapture stays off so the app's own
    // console output is not exported.
    logs: {
      serviceName: 'ru-catfishing-web',
      environment: dev ? 'development' : 'production'
    }
  });

  posthog.logger.info('client initialized', { path: location.pathname });
}

// SvelteKit catches errors thrown during navigation, load and rendering, so they never reach
// window.onerror. Forward them to PostHog from this single global handler.
export async function handleError({ error, status, message }) {
  console.error(error);
  if (env.PUBLIC_POSTHOG_PROJECT_TOKEN?.trim()) {
    posthog.captureException(error);
    if (posthog.__loaded) posthog.logger.error('unhandled client error', { status });
  }
  return { message, status };
}
