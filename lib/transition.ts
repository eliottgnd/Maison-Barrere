"use client";

/* La transition d'une image partagée entre deux pages.

   Au clic sur un tirage, une copie de l'image est posée par-dessus la page,
   exactement à sa place, en dehors de React : elle survit au changement de
   page. La page d'arrivée la retrouve, la fait voler jusqu'à l'emplacement
   de sa propre image, puis la retire. */

export const ID_VOL = "maison-vol";

export function decoller(depuis: HTMLElement, rayon = 0): void {
  document.getElementById(ID_VOL)?.remove();
  const img = depuis.querySelector("img");
  if (!img) return;
  const r = depuis.getBoundingClientRect();
  const vol = document.createElement("div");
  vol.id = ID_VOL;
  vol.setAttribute("aria-hidden", "true");
  Object.assign(vol.style, {
    position: "fixed",
    left: `${r.left}px`,
    top: `${r.top}px`,
    width: `${r.width}px`,
    height: `${r.height}px`,
    zIndex: "90",
    overflow: "hidden",
    borderRadius: `${rayon}px`,
    pointerEvents: "none",
  });
  const copie = document.createElement("img");
  copie.src = img.currentSrc || img.src;
  copie.alt = "";
  Object.assign(copie.style, { width: "100%", height: "100%", objectFit: "cover", display: "block" });
  vol.appendChild(copie);
  document.body.appendChild(vol);
}

export function enVol(): HTMLElement | null {
  return document.getElementById(ID_VOL);
}
