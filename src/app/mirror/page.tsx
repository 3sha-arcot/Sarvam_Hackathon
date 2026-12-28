import type { Metadata } from "next";
import { Mirror } from "@/components/Mirror";
import { Shell } from "@/components/Shell";

export const metadata: Metadata = {
  title: "Khud ko call karo",
  description: "Phone yourself about the thing you keep putting off. An AI copy of your own voice picks up.",
};

export default function Page() {
  return (
    <Shell workspace={null}>
      <Mirror />
    </Shell>
  );
}
