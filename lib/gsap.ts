"use client";

import { gsap } from "gsap";
import { SplitText } from "gsap/SplitText";
import { Draggable } from "gsap/Draggable";
import { InertiaPlugin } from "gsap/InertiaPlugin";
import { CustomEase } from "gsap/CustomEase";
import { DrawSVGPlugin } from "gsap/DrawSVGPlugin";
import { MorphSVGPlugin } from "gsap/MorphSVGPlugin";
import { ScrambleTextPlugin } from "gsap/ScrambleTextPlugin";

/* Un seul endroit enregistre les greffons.

   Importer `gsap` depuis ce module suffit à garantir que SplitText,
   Draggable, l'inertie, le tracé (DrawSVG) et le morphing (MorphSVG) sont
   là. L'appel est protégé par `window` : le
   module est importé par des composants clients, que Next rend tout de
   même une fois côté serveur. */
if (typeof window !== "undefined") {
  gsap.registerPlugin(SplitText, Draggable, InertiaPlugin, CustomEase, DrawSVGPlugin, MorphSVGPlugin, ScrambleTextPlugin);

  /* Les deux courbes de la maison.

     « pose » : un objet qu'on dépose sur la table, il arrive vite et se
     cale lentement. « bascule » : un mouvement de main, qui part et
     s'arrête en douceur, pour les pivots et les dépliages. */
  CustomEase.create("pose", "0.16, 1, 0.3, 1");
  CustomEase.create("bascule", "0.77, 0, 0.18, 1");
}

export { gsap, SplitText, Draggable, MorphSVGPlugin };

/** Le mouvement réduit, lu au moment de l'appel. */
export function mouvementReduit(): boolean {
  return typeof window !== "undefined" && matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/** Vrai quand l'appareil a un vrai survol (souris, trackpad). */
export function survolPossible(): boolean {
  return typeof window !== "undefined" && matchMedia("(hover: hover) and (pointer: fine)").matches;
}
