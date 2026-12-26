import type { Metadata } from "next";
import { LocaleFrame } from "@/components/Locale";
import { GameView } from "@/components/GameView";

export const metadata: Metadata = { title: "Bahana Challenge | Kal Pakka" };

export default function GamePage() {
  return <LocaleFrame><GameView /></LocaleFrame>;
}
