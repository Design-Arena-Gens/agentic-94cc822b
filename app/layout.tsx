import "./globals.css";

import { type ReactNode } from "react";

export const metadata = {
  title: "Agentic Caller",
  description: "AI calling agent simulator with voice and scripted intelligence"
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
