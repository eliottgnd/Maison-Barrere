"use client";

import { useLayoutEffect, useRef } from "react";
import Image from "next/image";
import { gsap, mouvementReduit, survolPossible } from "@/lib/gsap";
import { useEntree } from "@/components/menu/MenuProvider";
import Nav from "@/components/nav/Nav";
import Horloge from "@/components/nav/Horloge";
import carte from "@/assets/carte/carte.jpg";
import pli from "@/assets/carte/pli.svg";
import repere from "@/assets/carte/repere.svg";
import styles from "./carte.module.css";

/* Où nous trouver : une carte routière pliée en trois.

   Elle arrive fermée, à plat sur la table, et se déplie volet après volet —
   les plis gardent leur ombre. Puis les deux ateliers, Marseille et
   Barcelone, tombent sur la carte et se mettent à battre. La carte penche
   un peu vers la souris, comme tenue à bout de bras. */

const LARGEUR = 925;

/* Les trois volets, découpés aux plis de la maquette (295 px et 630 px). */
const VOLETS = [
  { cote: "gauche", x: 0, largeur: 295 },
  { cote: "centre", x: 295, largeur: 335 },
  { cote: "droite", x: 630, largeur: 295 },
] as const;

const REPERES = [
  { ville: "Marseille", x: 578, y: 234 },
  { ville: "Barcelone", x: 499, y: 297 },
];

export default function Carte() {
  const racine = useRef<HTMLElement>(null);
  const cadre = useRef<HTMLDivElement>(null);
  const plan = useRef<HTMLDivElement>(null);
  const entree = useRef<gsap.core.Timeline | null>(null);

  /* La carte garde ses proportions et se met à l'échelle de son cadre. */
  useLayoutEffect(() => {
    const c = cadre.current;
    const p = plan.current;
    if (!c || !p) return;
    const ajuster = () => {
      p.style.scale = String(c.clientWidth / LARGEUR);
      p.dataset.pret = "oui";
    };
    ajuster();
    const ro = new ResizeObserver(ajuster);
    ro.observe(c);
    return () => ro.disconnect();
  }, []);

  useLayoutEffect(() => {
    const ctx = gsap.context(() => {
      entree.current = gsap
        .timeline({ paused: true })
        .fromTo(
          "[data-inclinaison]",
          { autoAlpha: 0, y: 140, rotationX: 58, rotationZ: -6, scale: 0.86 },
          { autoAlpha: 1, y: 0, rotationX: 0, rotationZ: 0, scale: 1, duration: 1.5, ease: "pose" },
        )
        .fromTo(
          "[data-volet='gauche']",
          { rotationY: 178 },
          { rotationY: 0, duration: 1.3, ease: "bascule" },
          0.75,
        )
        .fromTo(
          "[data-volet='droite']",
          { rotationY: -176 },
          { rotationY: 0, duration: 1.3, ease: "bascule" },
          1.1,
        )
        .fromTo("[data-ombre='gauche']", { opacity: 0.6 }, { opacity: 0, duration: 1.3, ease: "bascule" }, 0.75)
        .fromTo("[data-ombre='droite']", { opacity: 0.6 }, { opacity: 0, duration: 1.3, ease: "bascule" }, 1.1)
        .from("[data-pli]", { autoAlpha: 0, duration: 0.8, ease: "power1.out" }, 2.1)
        .from(
          "[data-repere]",
          { autoAlpha: 0, y: -46, scale: 0.2, duration: 0.9, ease: "back.out(2.4)", stagger: 0.16 },
          2.25,
        )
        .add(() => racine.current?.setAttribute("data-battement", ""), 3);
    }, racine);
    return () => ctx.revert();
  }, []);

  useEntree(() => {
    if (mouvementReduit()) entree.current?.progress(1);
    else entree.current?.play(0);
  });

  /* La carte penche vers la souris. */
  useLayoutEffect(() => {
    if (!survolPossible() || mouvementReduit()) return;
    const cible = racine.current?.querySelector("[data-tenue]");
    if (!cible) return;
    const rx = gsap.quickTo(cible, "rotationX", { duration: 1.2, ease: "power3.out" });
    const ry = gsap.quickTo(cible, "rotationY", { duration: 1.2, ease: "power3.out" });
    const bouger = (e: PointerEvent) => {
      ry((e.clientX / innerWidth - 0.5) * 9);
      rx(-(e.clientY / innerHeight - 0.5) * 7);
    };
    addEventListener("pointermove", bouger);
    return () => {
      removeEventListener("pointermove", bouger);
      gsap.killTweensOf(cible);
    };
  }, []);

  return (
    <main ref={racine} className={styles.page}>
      <h1 className="sr-only">Où nous trouver</h1>
      <Nav fil={[{ titre: "Où nous trouver", info: <Horloge /> }]} />

      <div ref={cadre} className={styles.cadre}>
        <div ref={plan} className={styles.plan}>
          <div className={styles.tenue} data-tenue>
            <div className={styles.inclinaison} data-inclinaison data-entree>
              {VOLETS.map((v) => (
                <div
                  key={v.cote}
                  className={styles.volet}
                  data-volet={v.cote}
                  style={{ left: v.x, width: v.largeur } as React.CSSProperties}
                >
                  <div className={styles.recto}>
                    <div className={styles.image} style={{ left: -55.96 - v.x }}>
                      <Image
                        src={carte}
                        alt={v.cote === "centre" ? "Carte de la France et de l’Espagne, de Barcelone à Marseille" : ""}
                        fill
                        sizes="1040px"
                        preload={v.cote === "centre"}
                      />
                    </div>
                    {v.cote !== "centre" && <div className={styles.ombre} data-ombre={v.cote} />}
                  </div>
                  {v.cote !== "centre" && <div className={styles.verso} />}
                </div>
              ))}

              {[295, 630].map((x) => (
                <div key={x} className={styles.pli} style={{ left: x }} data-pli>
                  <div className={styles.pliTrait}>
                    <Image src={pli} alt="" width={426} height={41} className={styles.pliImage} />
                  </div>
                </div>
              ))}

              {REPERES.map((r) => (
                <button
                  key={r.ville}
                  type="button"
                  className={styles.repere}
                  style={{ left: r.x, top: r.y }}
                  aria-label={`Atelier — ${r.ville}`}
                  data-repere
                >
                  <span className={styles.pouls} aria-hidden="true" />
                  <Image src={repere} alt="" width={114} height={114} className={styles.repereImage} />
                  <span className={styles.ville}>{r.ville}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
