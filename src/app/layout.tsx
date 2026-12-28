import type { Metadata, Viewport } from "next";
import { LOOK_SCRIPT } from "@/components/look";
import { fonts } from "./fonts";
import { ROOMS } from "./rooms";
import "./globals.css";

const what = "It calls the people who said “kal ho jayega”, finds who is really holding things up, and tells you when it’s you.";
// Vercel sets this while it builds. Without it, link previews use the address of this computer.
const host = process.env.VERCEL_PROJECT_PRODUCTION_URL;

export const metadata: Metadata = {
  metadataBase: new URL(host ? `https://${host}` : "http://localhost:3000"),
  title: { default: "Kal Pakka: “kal ho jayega” isn’t a date", template: "%s | Kal Pakka" },
  description: what,
  applicationName: "Kal Pakka",
  openGraph: { type: "website", siteName: "Kal Pakka", title: "“Kal ho jayega” isn’t a date.", description: what, locale: "en_IN" },
  twitter: { card: "summary_large_image", title: "“Kal ho jayega” isn’t a date.", description: what },
};

export const viewport: Viewport = {
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#fff6e2" },
    { media: "(prefers-color-scheme: dark)", color: "#0d2a2d" },
  ],
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    // The script below sets the saved theme on <html> before anything is painted, so React must not mind the difference.
    <html data-scroll-behavior="smooth" data-rooms={ROOMS ? "on" : undefined} lang="en" className={`${fonts} h-full antialiased`} suppressHydrationWarning>
      <body className="flex min-h-full flex-col">
        <script dangerouslySetInnerHTML={{ __html: LOOK_SCRIPT }} />
        {children}
      </body>
    </html>
  );
}
