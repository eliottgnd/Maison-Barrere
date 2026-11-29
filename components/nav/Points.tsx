"use client";

import { useEffect, useLayoutEffect, useRef } from "react";
import { gsap, mouvementReduit } from "@/lib/gsap";

/* Les trois points de la puce « Menu », dessinés comme dans la maquette
   (11,25 px, points de 1,875 px de rayon) mais vivants.

   - Au repos, ils tournent d'une place de temps en temps, comme une
     respiration.
   - Menu ouvert, ils s'alignent en ligne : le menu se lit « ouvert ».

   `ouvert` pilote l'état ; la couleur suit `currentColor`. */

const TRIANGLE = [
  { cx: 5.625, cy: 5.625 },
  { cx: 9.375, cy: 9.375 },
  { cx: 9.375, cy: 1.875 },
];

const LIGNE = [
  { cx: 1.875, cy: 5.625 },
  { cx: 5.625, cy: 5.625 },
  { cx: 9.375, cy: 5.625 },
];

export default function Points({ ouvert = false, className }: { ouvert?: boolean; className?: string }) {
  const racine = useRef<SVGSVGElement>(null);
  const tour = useRef(0);

  /* La respiration : chaque point prend la place du suivant. */
  useEffect(() => {
    const svg = racine.current;
    if (!svg || ouvert || mouvementReduit()) return;
    const points = Array.from(svg.querySelectorAll("circle"));
    const id = window.setInterval(() => {
      tour.current = (tour.current + 1) % 3;
      points.forEach((p, i) => {
        const cible = TRIANGLE[(i + tour.current) % 3];
        gsap.to(p, { attr: cible, duration: 0.7, ease: "bascule", delay: i * 0.06 });
      });
    }, 2600);
    return () => clearInterval(id);
  }, [ouvert]);

  /* Ouvert : en ligne. Fermé : retour au triangle. */
  useLayoutEffect(() => {
    const svg = racine.current;
    if (!svg) return;
    const points = Array.from(svg.querySelectorAll("circle"));
    const d = mouvementReduit() ? 0 : 0.6;
    points.forEach((p, i) => {
      const cible = ouvert ? LIGNE[i] : TRIANGLE[(i + tour.current) % 3];
      gsap.to(p, { attr: cible, duration: d, ease: "bascule", delay: i * 0.05, overwrite: true });
    });
  }, [ouvert]);

  return (
    <svg
      ref={racine}
      className={className}
      width="11.25"
      height="11.25"
      viewBox="0 0 11.25 11.25"
      fill="currentColor"
      aria-hidden="true"
      style={{ overflow: "visible", flex: "none" }}
    >
      {TRIANGLE.map((p, i) => (
        <circle key={i} cx={p.cx} cy={p.cy} r="1.875" />
      ))}
    </svg>
  );
}
