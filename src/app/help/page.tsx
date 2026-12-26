import type { Metadata } from "next";
import { HelpView } from "@/components/HelpView";

export const metadata: Metadata = { title: "Settings" };

export default function Page() {
  return <HelpView />;
}
