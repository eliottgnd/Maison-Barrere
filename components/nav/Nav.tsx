"use client";

import { useLayoutEffect, useRef } from "react";
import Image from "next/image";
import Link from "next/link";
import { gsap, mouvementReduit, survolPossible } from "@/lib/gsap";
import { useEntree, useMenu } from "@/components/menu/MenuProvider";
import Fleche from "@/components/menu/Fleche";
import dotsMenuSombre from "@/assets/icones/dots-menu-sombre.svg";
import dotsMenuClair from "@/assets/icones/dots-menu-clair.svg";
import dotsPageClair from "@/assets/icones/dots-page-clair.svg";
import dotsPageSombre from "@/assets/icones/dots-page-sombre.svg";
import styles from "./nav.module.css";

/* La barre des pages.

   La maquette donne deux puces : « Menu » et la pièce où l'on est. On en
   garde le dessin — 80 px de haut, le nom en haut à gauche, les points en
   haut à droite — et on se sert du bas, laissé vide, pour une ligne
   d'information vivante : le nombre de projets, l'heure à l'atelier…

   - « Menu » est une plaque de verre ; le menu naît d'elle quand on clique.
   - Le fil : les pièces traversées (Archives › Jonak) ; les premières
     ramènent en arrière, la dernière est la pièce courante, pleine.
   - À droite, Instagram, où se passent les commandes.

   Chaque puce est un peu aimantée par la souris. */

export type Etape = { titre: string; href?: string; info?: React.ReactNode };

export default function Nav({
  fil = [],
  theme = "clair",
  instagram = true,
}: {
  fil?: Etape[];
  theme?: "clair" | "sombre";
  instagram?: boolean;
}) {
  const { ouvrir } = useMenu();
  const racine = useRef<HTMLElement>(null);
  const boutonMenu = useRef<HTMLButtonElement>(null);
  const tl = useRef<gsap.core.Timeline | null>(null);
  const sombre = theme === "sombre";

  useLayoutEffect(() => {
    const ctx = gsap.context(() => {
      const puces = gsap.utils.toArray<HTMLElement>("[data-entree]");
      tl.current = gsap
        .timeline({ paused: true })
        .fromTo(
          puces,
          { autoAlpha: 0, y: -22, scale: 0.94, transformOrigin: "0% 0%" },
          { autoAlpha: 1, y: 0, scale: 1, duration: 1.1, ease: "pose", stagger: 0.08 },
        )
        .from("[data-info]", { autoAlpha: 0, y: 6, duration: 0.8, ease: "pose", stagger: 0.08 }, 0.45);
    }, racine);
    return () => ctx.revert();
  }, []);

  useEntree(() => {
    if (mouvementReduit()) tl.current?.progress(1);
    else tl.current?.play(0.1);
  });

  /* L'aimant : la puce glisse de quelques pixels vers le pointeur. */
  useLayoutEffect(() => {
    if (!survolPossible() || mouvementReduit()) return;
    const puces = Array.from(racine.current?.querySelectorAll<HTMLElement>("[data-aimant]") ?? []);
    const nettoyages = puces.map((p) => {
      const x = gsap.quickTo(p, "x", { duration: 0.6, ease: "power3.out" });
      const y = gsap.quickTo(p, "y", { duration: 0.6, ease: "power3.out" });
      const bouger = (e: PointerEvent) => {
        const r = p.getBoundingClientRect();
        x(((e.clientX - r.left) / r.width - 0.5) * 8);
        y(((e.clientY - r.top) / r.height - 0.5) * 6);
      };
      const partir = () => {
        x(0);
        y(0);
      };
      p.addEventListener("pointermove", bouger);
      p.addEventListener("pointerleave", partir);
      return () => {
        p.removeEventListener("pointermove", bouger);
        p.removeEventListener("pointerleave", partir);
      };
    });
    return () => nettoyages.forEach((n) => n());
  }, []);

  const courante = fil.length - 1;

  return (
    <nav ref={racine} className={styles.nav} data-theme={theme} aria-label="Navigation">
        <div className={styles.groupe}>
          <button
            ref={boutonMenu}
            type="button"
            className={`${styles.puce} ${styles.menu} verre`}
            data-teinte={sombre ? undefined : "fume"}
            onClick={() => ouvrir("page", boutonMenu.current?.getBoundingClientRect())}
            data-entree
            data-aimant
          >
            <span className={styles.haut}>
              <span>Menu</span>
              <Image className={styles.dots} src={sombre ? dotsMenuClair : dotsMenuSombre} alt="" width={11.25} height={11.25} />
            </span>
            <span className={styles.survol} aria-hidden="true">
              Ouvrir
            </span>
          </button>

          {fil.map((e, i) => {
            const contenu = (
              <>
                <span className={styles.haut}>
                  <span>{e.titre}</span>
                  {i === courante ? (
                    <Image
                      className={styles.dots}
                      src={sombre ? dotsPageSombre : dotsPageClair}
                      alt=""
                      width={11.25}
                      height={11.25}
                    />
                  ) : (
                    <span className={styles.retour} aria-hidden="true">
                      ←
                    </span>
                  )}
                </span>
                {e.info && (
                  <span className={styles.info} data-info>
                    {e.info}
                  </span>
                )}
              </>
            );
            return i === courante || !e.href ? (
              <span key={e.titre} className={`${styles.puce} ${styles.page}`} aria-current="page" data-entree>
                {contenu}
              </span>
            ) : (
              <Link
                key={e.titre}
                href={e.href}
                className={`${styles.puce} ${styles.lien} verre`}
                data-teinte={sombre ? undefined : "fume"}
                data-entree
                data-aimant
              >
                {contenu}
              </Link>
            );
          })}
        </div>

        {instagram && (
          <a
            href="https://instagram.com/maison_barrere"
            target="_blank"
            rel="noreferrer"
            className={`${styles.puce} ${styles.instagram} verre`}
            data-teinte={sombre ? undefined : "fume"}
            data-entree
            data-aimant
          >
            <span className={styles.haut}>
              <span>Instagram</span>
              <span className={styles.fleche} aria-hidden="true">
                <Fleche />
              </span>
            </span>
            <span className={styles.info} data-info>
              @maison_barrere
            </span>
          </a>
        )}
    </nav>
  );
}
