"use client";

import {
  ErrorMessage,
  type ErrorMessageProps,
} from "@/components/ui/error-message";
import "./globals.css";

/** Used when the root layout itself fails, so it has to bring its own page. */
export default function GlobalError(props: ErrorMessageProps) {
  return (
    <html lang="en">
      <body className="bg-canvas font-sans text-gray-900 antialiased">
        <title>Something went wrong</title>
        <ErrorMessage {...props} />
      </body>
    </html>
  );
}
