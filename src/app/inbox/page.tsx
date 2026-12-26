import type { Metadata } from "next";
import { InboxView } from "@/components/InboxView";

export const metadata: Metadata = { title: "Inbox | Kal Pakka" };

export default function Page() {
  return <InboxView />;
}
