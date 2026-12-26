import type { Metadata } from "next";
import { HelpView } from "@/components/HelpView";

export const metadata: Metadata = { title: "Settings | Kal Pakka" };

export default function Page() {
  return <HelpView />;
}
