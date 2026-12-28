import type { Metadata } from "next";
import { Dangal } from "@/components/Dangal";
import { Shell } from "@/components/Shell";
import saved from "@/core/dangal-saved.json";
import type { SavedFights } from "@/core/dangal";

export const metadata: Metadata = {
  title: "Bahana Dangal",
  description: "Six AI excuse-makers try to break our agent, all at once. Then you invent one.",
};

export default function Page() {
  return (
    <Shell here="game" workspace={null}>
      <Dangal saved={saved as SavedFights} />
    </Shell>
  );
}
