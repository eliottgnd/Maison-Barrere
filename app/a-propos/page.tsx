import type { Metadata } from "next";
import APropos from "@/components/a-propos/APropos";

export const metadata: Metadata = {
  title: "A propos",
  description:
    "Le manifeste de Juliette Barrère : verre, vaisselle sur mesure et mobilier en bois, entre art contemporain et artisanat.",
};

export default function Page() {
  return <APropos />;
}
