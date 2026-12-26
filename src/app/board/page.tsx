import type { Metadata } from "next";
import { LiveBoard } from "@/components/LiveBoard";

export const metadata: Metadata = { title: "Your board" };

export default function BoardPage() {
  return <LiveBoard />;
}
