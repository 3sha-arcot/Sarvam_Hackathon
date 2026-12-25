import type { Metadata, Viewport } from "next";
import { Anek_Devanagari } from "next/font/google";
import "./globals.css";

// Roman and Hindi letters in one font. It's built into the app, so visitors never contact Google.
const anek = Anek_Devanagari({ subsets: ["latin", "devanagari"], axes: ["wdth"], variable: "--font-anek" });

export const metadata: Metadata = {
  title: "Kal Pakka",
  description:
    "An AI agent that chases everyone who said \"kal ho jayega\" and finds out who is really holding things up.",
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#d5e4de" },
    { media: "(prefers-color-scheme: dark)", color: "#10201e" },
  ],
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${anek.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
