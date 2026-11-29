import type { Metadata } from "next";
import Contact from "@/components/contact/Contact";

export const metadata: Metadata = {
  title: "Contact",
  description: "Écrire à Maison Barrere pour une pièce sur mesure : verre, vaisselle, mobilier.",
};

export default function Page() {
  return <Contact />;
}
