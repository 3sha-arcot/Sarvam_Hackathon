import type { Metadata } from "next";
import { GameView } from "@/components/GameView";

export const metadata: Metadata = { title: "Bahana Challenge | Kal Pakka" };

export default function GamePage() {
  return <GameView />;
}
