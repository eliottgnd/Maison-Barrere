"use client";

import { useLayoutEffect, useRef } from "react";
import Image from "next/image";
import { gsap, Draggable, mouvementReduit, survolPossible } from "@/lib/gsap";
import { useEntree } from "@/components/menu/MenuProvider";
import Nav from "@/components/nav/Nav";
import Scene from "@/components/scene/Scene";
import { ARCHIVES } from "./donnees";
import styles from "./archives.module.css";

/* Les archives : des tirages éparpillés sur une table blanche.

   Ils arrivent un à un, comme posés à la main, et restent mobiles : on peut
   les attraper et les faire glisser — ils filent sur leur élan et
   s'arrêtent au bord de la table. Au repos, chacun suit un peu la souris,
   selon sa profondeur. Sur téléphone, la table devient une planche-contact
   en deux colonnes. */
export default function Archives() {
  const racine = useRef<HTMLElement>(null);
  const entree = useRef<gsap.core.Timeline | null>(null);

  useLayoutEffect(() => {
    const ctx = gsap.context(() => {
      const cartes = gsap.utils.toArray<HTMLElement>("[data-carte]");
      const images = gsap.utils.toArray<HTMLElement>("[data-tirage]");
      const legendes = gsap.utils.toArray<HTMLElement>("[data-legende]");

      entree.current = gsap
        .timeline({ paused: true })
        .fromTo(
          cartes,
          {
            autoAlpha: 0,
            y: () => gsap.utils.random(90, 160),
            x: () => gsap.utils.random(-40, 40),
            rotation: () => gsap.utils.random(-9, 9),
          },
          { autoAlpha: 1, y: 0, x: 0, rotation: 0, duration: 1.4, ease: "pose", stagger: { each: 0.09, from: "random" } },
        )
        .fromTo(
          images,
          { clipPath: "inset(100% 0% 0% 0%)" },
          { clipPath: "inset(0% 0% 0% 0%)", duration: 1.1, ease: "bascule", stagger: { each: 0.09, from: "random" } },
          0.05,
        )
        .from(legendes, { autoAlpha: 0, x: -8, duration: 0.8, ease: "pose", stagger: 0.06 }, 0.7);
    }, racine);
    return () => ctx.revert();
  }, []);

  useEntree(() => {
    if (mouvementReduit()) {
      entree.current?.progress(1);
      return;
    }
    entree.current?.play(0);
  });

  /* Le glisser et la parallaxe, seulement sur un écran large avec souris :
     au doigt, la planche défile. */
  useLayoutEffect(() => {
    if (!survolPossible() || innerWidth < 768 || mouvementReduit()) return;
    const table = racine.current?.querySelector<HTMLElement>("[data-table]");
    if (!table) return;

    const ctx = gsap.context(() => {
      const cartes = gsap.utils.toArray<HTMLElement>("[data-carte]");
      let z = 10;

      const glisseurs = cartes.map((carte) =>
        Draggable.create(carte.querySelector("[data-poignee]"), {
          type: "x,y",
          inertia: true,
          throwResistance: 2400,
          bounds: table,
          edgeResistance: 0.75,
          zIndexBoost: false,
          onPress() {
            carte.style.zIndex = String(++z);
            gsap.to(carte.querySelector("[data-poignee]"), { scale: 1.04, rotation: gsap.utils.random(-3, 3), duration: 0.4, ease: "pose" });
          },
          onRelease() {
            gsap.to(carte.querySelector("[data-poignee]"), { scale: 1, duration: 0.6, ease: "pose" });
          },
        })[0],
      );

      /* La parallaxe : chaque carte suit la souris de quelques pixels. */
      const suivis = cartes.map((carte) => {
        const p = Number(carte.dataset.profondeur ?? 1);
        const couche = carte.querySelector("[data-parallaxe]");
        return {
          p,
          x: gsap.quickTo(couche, "x", { duration: 1.2, ease: "power3.out" }),
          y: gsap.quickTo(couche, "y", { duration: 1.2, ease: "power3.out" }),
        };
      });
      const bouger = (e: PointerEvent) => {
        if (glisseurs.some((g) => g.isPressed || g.isThrowing)) return;
        const dx = e.clientX / innerWidth - 0.5;
        const dy = e.clientY / innerHeight - 0.5;
        for (const s of suivis) {
          s.x(-dx * 26 * s.p);
          s.y(-dy * 18 * s.p);
        }
      };
      addEventListener("pointermove", bouger);
      return () => removeEventListener("pointermove", bouger);
    }, racine);
    return () => ctx.revert();
  }, []);

  return (
    <main ref={racine} className={styles.archives}>
      <h1 className="sr-only">Archives</h1>
      <Nav page="Archives" />
      <Scene fluide>
        <ul className={styles.table} data-table>
          {ARCHIVES.map((a) => (
            <li
              key={a.nom.join(" ")}
              className={styles.carte}
              style={{ "--x": `${a.x}px`, "--y": `${a.y}px`, "--largeur": `${a.largeur}px` } as React.CSSProperties}
              data-carte
              data-entree
              data-profondeur={a.profondeur}
            >
              <div className={styles.parallaxe} data-parallaxe>
                <figure className={styles.poignee} data-poignee>
                  <div className={styles.tirage} data-tirage>
                    <Image
                      src={a.image}
                      alt={a.nom.join(" ")}
                      fill
                      sizes="(max-width: 767px) 50vw, 280px"
                      quality={90}
                      className={styles.image}
                      draggable={false}
                    />
                  </div>
                  <figcaption className={styles.legende} data-legende>
                    <span className={styles.pastille} style={{ background: a.couleur }} aria-hidden="true" />
                    <span className={styles.nom}>
                      {a.nom.map((ligne) => (
                        <span key={ligne}>{ligne}</span>
                      ))}
                    </span>
                  </figcaption>
                </figure>
              </div>
            </li>
          ))}
        </ul>
      </Scene>
    </main>
  );
}
