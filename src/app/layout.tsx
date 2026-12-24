import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Kal Pakka",
  description:
    "An AI agent that chases everyone who said \"kal ho jayega\" and finds out who is really holding things up.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
