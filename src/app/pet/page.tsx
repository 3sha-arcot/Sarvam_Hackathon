import type { Metadata } from "next";
import { PetPage } from "@/components/pet/PetPage";

export const metadata: Metadata = {
  title: "Pakku, the calendar pet",
  description: "A little calendar page that watches your reminders and promises, and worries as the time runs out.",
};

export default function Page() {
  return <PetPage />;
}
