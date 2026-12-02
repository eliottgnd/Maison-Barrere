import type { Metadata } from "next";
import Carte from "@/components/carte/Carte";

export const metadata: Metadata = {
  title: "Où nous trouver",
  description: "Les ateliers de Maison Barrere, entre Marseille et Barcelone.",
};

export default function Page() {
  return <Carte />;
}
