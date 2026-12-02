import type { Metadata } from "next";
import Archives from "@/components/archives/Archives";

export const metadata: Metadata = {
  title: "Archives",
  description: "Collaborations et pièces de Maison Barrere : Jonak, Longchamp, Maïgo, Iconic House, Bus Palladium, Porte-cigarette, Gambette.",
};

export default function Page() {
  return <Archives />;
}
