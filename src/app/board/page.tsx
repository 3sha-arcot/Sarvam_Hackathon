import type { Metadata } from "next";
import { BoardPreview } from "@/components/BoardPreview";
import { KITCHEN } from "@/components/fixtures";

export const metadata: Metadata = { title: "Your board | Kal Pakka" };

export default function BoardPage() {
  return <BoardPreview state={KITCHEN.you} />;
}
