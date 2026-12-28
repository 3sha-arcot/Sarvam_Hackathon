import { Suspense, type ReactNode } from "react";
import { connection } from "next/server";
import { notFound } from "next/navigation";
import { roomsEnabled } from "@/db/rooms";

async function Availability({ children }: { children: ReactNode }) {
  await connection();
  if (!roomsEnabled()) notFound();
  return children;
}

export default function Layout({ children }: { children: ReactNode }) {
  return <Suspense fallback={null}><Availability>{children}</Availability></Suspense>;
}
