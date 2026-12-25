export const sentryOptions = {
  dsn: process.env.NEXT_PUBLIC_SENTRY_DSN,
  enabled: Boolean(process.env.NEXT_PUBLIC_SENTRY_DSN),
  // Keine IP-Adressen, Kopfzeilen oder Anfrageinhalte (Fotos, Zugangscode) an Sentry.
  dataCollection: {
    userInfo: false,
    cookies: false,
    httpHeaders: false,
    httpBodies: [],
    urlQueryParams: false,
    genAI: { inputs: false, outputs: false },
  },
  tracesSampleRate: 0.1,
  beforeSend<T extends { request?: { data?: unknown; headers?: unknown; cookies?: unknown } }>(event: T): T {
    if (event.request) {
      delete event.request.data;
      delete event.request.headers;
      delete event.request.cookies;
    }
    return event;
  },
};
