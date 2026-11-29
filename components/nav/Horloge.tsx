"use client";

import { useEffect, useState } from "react";

/* L'heure à l'atelier — Marseille et Barcelone vivent à la même heure.
   Calculée après le montage : le serveur ne connaît pas l'heure du
   visiteur, et une heure figée au moment du rendu serait fausse. */
export default function Horloge() {
  const [heure, setHeure] = useState<string | null>(null);

  useEffect(() => {
    const format = new Intl.DateTimeFormat("fr-FR", {
      hour: "2-digit",
      minute: "2-digit",
      timeZone: "Europe/Paris",
    });
    const maj = () => setHeure(format.format(new Date()));
    maj();
    const id = setInterval(maj, 15_000);
    return () => clearInterval(id);
  }, []);

  return <span suppressHydrationWarning>À l’atelier · {heure ?? "--:--"}</span>;
}
