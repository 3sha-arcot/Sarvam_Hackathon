import { Suspense } from "react";
import { Room } from "@/components/Room";

export const metadata = { title: "Panchayat", robots: { index: false, follow: false }, referrer: "no-referrer" };

export default function Page({ params }: PageProps<"/room/[token]">) {
  return <Suspense fallback={<p>Opening…</p>}><Room params={params} /></Suspense>;
}
