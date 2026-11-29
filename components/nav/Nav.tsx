"use client";

import { useLayoutEffect, useRef } from "react";
import Image from "next/image";
import { gsap, mouvementReduit } from "@/lib/gsap";
import { useEntree, useMenu } from "@/components/menu/MenuProvider";
import dotsMenuSombre from "@/assets/icones/dots-menu-sombre.svg";
import dotsMenuClair from "@/assets/icones/dots-menu-clair.svg";
import dotsPageClair from "@/assets/icones/dots-page-clair.svg";
import dotsPageSombre from "@/assets/icones/dots-page-sombre.svg";
import styles from "./nav.module.css";

/* Les deux puces du coin : « Menu », qui ouvre le menu, et la pièce où l'on
   se trouve. Trois points sur la première, deux sur la seconde — c'est le
   dessin de la maquette.

   Deux thèmes : `clair` (pages blanches) et `sombre` (le manifeste, sur fond
   noir). La puce de page est absente sur le contact, où la pièce s'annonce
   déjà au centre de l'écran. */
export default function Nav({ page, theme = "clair" }: { page?: string; theme?: "clair" | "sombre" }) {
  const { ouvrir } = useMenu();
  const racine = useRef<HTMLElement>(null);
  const tl = useRef<gsap.core.Timeline | null>(null);

  useLayoutEffect(() => {
    const ctx = gsap.context(() => {
      const puces = gsap.utils.toArray<HTMLElement>("[data-entree]");
      tl.current = gsap
        .timeline({ paused: true })
        .fromTo(
          puces,
          { autoAlpha: 0, y: -18, rotation: -2 },
          { autoAlpha: 1, y: 0, rotation: 0, duration: 1, ease: "pose", stagger: 0.09 },
        );
    }, racine);
    return () => ctx.revert();
  }, []);

  useEntree(() => {
    if (mouvementReduit()) tl.current?.progress(1);
    else tl.current?.play(0.1);
  });

  const sombre = theme === "sombre";

  return (
    <nav ref={racine} className={styles.nav} data-theme={theme} aria-label="Navigation">
      <button type="button" className={`${styles.puce} ${styles.menu}`} onClick={() => ouvrir("page")} data-entree>
        <span>Menu</span>
        <Image className={styles.dots} src={sombre ? dotsMenuClair : dotsMenuSombre} alt="" width={11.25} height={11.25} />
      </button>
      {page && (
        <span className={`${styles.puce} ${styles.page}`} aria-current="page" data-entree>
          <span>{page}</span>
          <Image className={styles.dots} src={sombre ? dotsPageSombre : dotsPageClair} alt="" width={11.25} height={11.25} />
        </span>
      )}
    </nav>
  );
}
