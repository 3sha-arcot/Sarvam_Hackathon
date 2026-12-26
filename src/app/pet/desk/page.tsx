import type { Metadata } from "next";
import { DeskPet } from "@/components/pet/DeskPet";

export const metadata: Metadata = { title: "Pakku", robots: { index: false } };

/** Only the pet, with nothing behind it. The Mac app and the floating window show this page. */
export default function Page() {
  return <DeskPet />;
}
