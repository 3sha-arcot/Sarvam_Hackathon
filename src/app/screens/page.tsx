import type { Metadata } from "next";
import { ScreensGallery } from "@/components/ScreensGallery";

export const metadata: Metadata = { title: "Every state | Kal Pakka", robots: { index: false } };

/** For the team: every state the board can be in, with sample data. Not linked from anywhere. */
export default function ScreensPage() {
  return <ScreensGallery />;
}
