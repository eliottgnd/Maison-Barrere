"use client";

import { useLayoutEffect, useRef } from "react";
import styles from "./scene.module.css";

/* La scène : le plateau de 1280 × 832 de la maquette, mis à l'échelle de
   l'écran.

   Les archives et le manifeste sont des compositions — des objets posés à
   des endroits précis, qui se chevauchent. Les réécrire en grille les
   trahirait ; on garde donc le plateau tel quel et on l'agrandit ou le
   réduit d'un bloc.

   - `contenir` : le plateau entier tient dans l'écran (les pages).
   - `couvrir` : il remplit l'écran quitte à déborder (l'intro). `foyer`
     dit quel point du plateau garder au centre quand il déborde.

   Sous 768 px, une scène `fluide` lâche le plateau : la page reprend un
   flux normal, décrit dans sa propre feuille de style. */

export const LARGEUR = 1280;
export const HAUTEUR = 832;

export default function Scene({
  children,
  mode = "contenir",
  fluide = false,
  foyer = [0.5, 0.5],
  className = "",
  plateauClassName = "",
}: {
  children: React.ReactNode;
  mode?: "contenir" | "couvrir";
  fluide?: boolean;
  foyer?: [number, number];
  className?: string;
  plateauClassName?: string;
}) {
  const cadre = useRef<HTMLDivElement>(null);
  const plateau = useRef<HTMLDivElement>(null);
  const [fx, fy] = foyer;

  useLayoutEffect(() => {
    const c = cadre.current;
    const p = plateau.current;
    if (!c || !p) return;

    const ajuster = () => {
      const w = c.clientWidth;
      const h = c.clientHeight;
      if (fluide && innerWidth < 768) {
        p.style.transform = "";
        p.dataset.pret = "fluide";
        return;
      }
      let s: number;
      if (mode === "couvrir") {
        s = Math.max(w / LARGEUR, h / HAUTEUR);
        // En portrait, couvrir n'en montrerait qu'une tranche : on garde au
        // moins 60 % de la largeur du plateau.
        s = Math.min(s, Math.max(w / (LARGEUR * 0.6), h / HAUTEUR * 0.75));
      } else {
        s = Math.min(w / LARGEUR, h / HAUTEUR);
      }
      const lw = LARGEUR * s;
      const lh = HAUTEUR * s;
      // Centre le foyer, sans laisser de vide sur les bords quand le
      // plateau déborde.
      let x = w / 2 - fx * lw;
      let y = h / 2 - fy * lh;
      x = lw >= w ? Math.min(0, Math.max(w - lw, x)) : (w - lw) / 2;
      y = lh >= h ? Math.min(0, Math.max(h - lh, y)) : (h - lh) / 2;
      p.style.transform = `translate3d(${x}px, ${y}px, 0) scale(${s})`;
      p.style.setProperty("--echelle", String(s));
      p.dataset.pret = "oui";
    };

    ajuster();
    const ro = new ResizeObserver(ajuster);
    ro.observe(c);
    return () => ro.disconnect();
  }, [mode, fluide, fx, fy]);

  return (
    <div ref={cadre} className={`${styles.cadre} ${className}`} data-fluide={fluide || undefined}>
      <div ref={plateau} className={`${styles.plateau} ${plateauClassName}`}>
        {children}
      </div>
    </div>
  );
}
