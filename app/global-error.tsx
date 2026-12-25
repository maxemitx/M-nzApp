"use client";

import * as Sentry from "@sentry/nextjs";
import { useEffect } from "react";

export default function GlobalError({ error, reset }: { error: Error; reset: () => void }) {
  useEffect(() => { Sentry.captureException(error); }, [error]);
  return (
    <html lang="de">
      <body>
        <h1>Die App ist abgestürzt</h1>
        <p>Deine gespeicherten Münzen sind nicht betroffen.</p>
        <button onClick={reset}>Neu laden</button>
      </body>
    </html>
  );
}
