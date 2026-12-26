import type { Metadata } from "next";
import { MemoryView } from "@/components/MemoryView";

export const metadata: Metadata = { title: "What did they say? | Kal Pakka" };

export default function Page() {
  return <MemoryView />;
}
