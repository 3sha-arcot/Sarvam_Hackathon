import type { Metadata } from "next";
import { GameView } from "@/components/GameView";

export const metadata: Metadata = { title: "Bahana Challenge", description: "Kal Pakka asks you for one firm day. You have 45 seconds to dodge politely." };

export default function GamePage() {
  return <GameView />;
}
