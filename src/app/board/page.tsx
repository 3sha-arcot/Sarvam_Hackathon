import type { Metadata } from "next";
import { LiveBoard } from "@/components/LiveBoard";

export const metadata: Metadata = { title: "Your board | Kal Pakka" };

export default function BoardPage() {
  return <LiveBoard />;
}
