"use client";

import { useEffect } from "react";

/* Le verre liquide.

   Deux couches. Partout : un verre dépoli — flou, saturation, un liseré
   clair en haut à gauche et un reflet qui suit la souris (voir `.verre`
   dans globals.css). Sur Chrome et ses cousins, qui savent appliquer un
   filtre SVG à l'arrière-plan d'un élément, une réfraction en plus : les
   bords de chaque plaque tordent ce qui passe derrière, comme l'épaisseur
   d'un verre poli, pendant que le centre reste net.

   La carte de déplacement est un dégradé : neutre au milieu, il monte vers
   les bords — c'est la tranche du verre. Rouge pour l'axe horizontal, vert
   pour le vertical. */

function carteDeplacement(): string {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="200" height="200" viewBox="0 0 200 200" preserveAspectRatio="none">
<defs>
<linearGradient id="r" x1="0" x2="1" y1="0" y2="0">
<stop offset="0" stop-color="rgb(0,0,0)"/><stop offset=".2" stop-color="rgb(128,0,0)"/>
<stop offset=".8" stop-color="rgb(128,0,0)"/><stop offset="1" stop-color="rgb(255,0,0)"/>
</linearGradient>
<linearGradient id="g" x1="0" x2="0" y1="0" y2="1">
<stop offset="0" stop-color="rgb(0,0,0)"/><stop offset=".22" stop-color="rgb(0,128,0)"/>
<stop offset=".78" stop-color="rgb(0,128,0)"/><stop offset="1" stop-color="rgb(0,255,0)"/>
</linearGradient>
</defs>
<rect width="200" height="200" fill="url(#r)"/>
<rect width="200" height="200" fill="url(#g)" style="mix-blend-mode:screen"/>
</svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

export default function Verre() {
  useEffect(() => {
    const racine = document.documentElement;
    // La réfraction n'est tentée que là où elle est rendue : les moteurs
    // Chromium. Ailleurs, le verre reste dépoli.
    const marques = (navigator as Navigator & { userAgentData?: { brands: { brand: string }[] } }).userAgentData
      ?.brands;
    if (marques?.some((m) => m.brand === "Chromium")) racine.classList.add("liquide");

    /* Le reflet suit la souris sur la plaque survolée. */
    let plaque: HTMLElement | null = null;
    const bouger = (e: PointerEvent) => {
      const cible = (e.target as Element | null)?.closest?.<HTMLElement>(".verre") ?? null;
      if (plaque && plaque !== cible) plaque.style.removeProperty("--reflet");
      plaque = cible;
      if (!cible) return;
      const r = cible.getBoundingClientRect();
      cible.style.setProperty("--mx", `${((e.clientX - r.left) / r.width) * 100}%`);
      cible.style.setProperty("--my", `${((e.clientY - r.top) / r.height) * 100}%`);
      cible.style.setProperty("--reflet", "1");
    };
    addEventListener("pointermove", bouger, { passive: true });
    return () => removeEventListener("pointermove", bouger);
  }, []);

  return (
    <svg width="0" height="0" aria-hidden="true" style={{ position: "absolute" }} focusable="false">
      <filter
        id="verre-liquide"
        x="0"
        y="0"
        width="1"
        height="1"
        primitiveUnits="objectBoundingBox"
        colorInterpolationFilters="sRGB"
      >
        <feImage href={carteDeplacement()} x="0" y="0" width="1" height="1" preserveAspectRatio="none" result="carte" />
        <feDisplacementMap in="SourceGraphic" in2="carte" scale="0.07" xChannelSelector="R" yChannelSelector="G" />
      </filter>
    </svg>
  );
}
