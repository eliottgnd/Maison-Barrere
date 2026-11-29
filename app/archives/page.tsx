import type { Metadata } from "next";
import Archives from "@/components/archives/Archives";

export const metadata: Metadata = {
  title: "Archives",
  description: "Collaborations de Maison Barrere : Jonak, Longchamp, Bus Palladium, Iconic House, Poissonnerie Kennedy.",
};

export default function Page() {
  return <Archives />;
}
