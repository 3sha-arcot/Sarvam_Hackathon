import type { Metadata } from "next";
import { Suspense } from "react";
import { connection } from "next/server";
import { Pipeline } from "@/components/Pipeline";
import { isLive } from "@/voice/sarvam";

export const metadata: Metadata = { title: "How Kal Pakka uses Sarvam" };

export default function Page() {
  return <Suspense fallback={<p className="p-6 text-soft">Opening the walkthrough…</p>}>
    <Walkthrough />
  </Suspense>;
}

async function Walkthrough() {
  await connection();
  return <Pipeline live={isLive()} />;
}
