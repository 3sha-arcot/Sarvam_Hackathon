import type { Metadata } from "next";
import { Suspense } from "react";
import { ReplyPage } from "@/components/ReplyPage";

// The address is the key to answering, so it isn't listed by search engines or passed on to other sites.
export const metadata: Metadata = { title: "Kal Pakka: a quick question", robots: { index: false, follow: false }, referrer: "no-referrer" };

export default function Page({ params }: PageProps<"/r/[token]">) {
  return (
    <Suspense fallback={<p className="p-6 text-soft">एक पल…</p>}>
      <Token params={params} />
    </Suspense>
  );
}

const Token = async ({ params }: { params: Promise<{ token: string }> }) => <ReplyPage token={(await params).token} />;
