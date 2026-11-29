"use client";

import { useLayoutEffect, useRef, useState } from "react";
import Image from "next/image";
import { gsap, mouvementReduit, survolPossible } from "@/lib/gsap";
import { useEntree } from "@/components/menu/MenuProvider";
import Nav from "@/components/nav/Nav";
import Horloge from "@/components/nav/Horloge";
import carte from "@/assets/carte/carte.jpg";
import pli from "@/assets/carte/pli.svg";
import repere from "@/assets/carte/repere.svg";
import CarteVivante, { type Lieu } from "./CarteVivante";
import styles from "./carte.module.css";

/* Où nous trouver : une carte routière pliée en trois.

   Elle arrive fermée, à plat sur la table, et se déplie volet après volet —
   les plis gardent leur ombre. Puis les deux ateliers, Marseille et
   Barcelone, tombent sur la carte et se mettent à battre. La carte penche
   un peu vers la souris, comme tenue à bout de bras.

   Pendant ce temps, la carte vivante se charge dessous (CarteVivante.tsx).
   Dès qu'elle est prête et la carte imprimée dépliée, l'une se fond dans
   l'autre : on peut alors la déplacer, zoomer, demander l'itinéraire. Si
   elle ne se charge pas, la carte imprimée reste. */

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

/* Les lieux de la carte vivante. Pour ajouter un lieu (Entre Salas, à
   Barcelone, dont l'adresse reste à préciser), il suffit d'une entrée de
   plus ici, avec ses coordonnées. */
const MARSEILLE: Lieu = {
  nom: "Marseille",
  sous: "Atelier Maison Barrere",
  lat: 43.2965,
  lng: 5.3698,
  requete: "Marseille, France",
  zoom: 11.5,
};
const BAR_BRUTAL: Lieu = {
  nom: "Bar Brutal",
  sous: "Carrer de la Barra de Ferro, 1 · Barcelone",
  lat: 41.3848,
  lng: 2.1812,
  requete: "Bar Brutal, Carrer de la Barra de Ferro 1, 08003 Barcelona",
  zoom: 14.5,
};
const LIEUX: Lieu[] = [MARSEILLE, BAR_BRUTAL];

/* Les raccourcis sous la carte. */
const VILLES: { nom: string; lieu: Lieu | null }[] = [
  { nom: "Vue d’ensemble", lieu: null },
  { nom: "Marseille", lieu: MARSEILLE },
  { nom: "Barcelone", lieu: BAR_BRUTAL },
];

type Poignee = { aller: (l: Lieu | null) => void; redimensionner: () => void; detruire: () => void };

export default function Carte() {
  const racine = useRef<HTMLElement>(null);
  const cadre = useRef<HTMLDivElement>(null);
  const plan = useRef<HTMLDivElement>(null);
  const entree = useRef<gsap.core.Timeline | null>(null);
  const vivante = useRef<HTMLDivElement>(null);
  const poignee = useRef<Poignee | null>(null);
  const etapes = useRef({ depliee: false, prete: false, montree: false });
  const [active, setActive] = useState<string | null>(null);

  /* La carte vivante se montre quand la carte imprimée est dépliée et
     qu'elle-même est chargée — dans l'ordre où les deux arrivent. */
  const montrer = () => {
    const e = etapes.current;
    if (!e.depliee || !e.prete || e.montree) return;
    e.montree = true;
    const v = vivante.current;
    const tenue = racine.current?.querySelector("[data-tenue]");
    if (!v) return;
    poignee.current?.redimensionner();
    const tl = gsap.timeline();
    tl.to(tenue ?? [], { rotationX: 0, rotationY: 0, duration: 0.8, ease: "pose", overwrite: true })
      .fromTo(v, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.9, ease: "power2.inOut" }, 0.1)
      .fromTo("[data-lieux]", { autoAlpha: 0, y: 10 }, { autoAlpha: 1, y: 0, duration: 0.8, ease: "pose" }, 0.6);
    // Au téléphone, la bande de 925 × 386 est trop basse pour s'y promener :
    // la carte vivante s'agrandit.
    if (innerWidth < 768) {
      tl.to(v, {
        height: Math.min(innerHeight * 0.62, 560),
        duration: 1,
        ease: "bascule",
        onUpdate: () => poignee.current?.redimensionner(),
      }, 0.9);
    }
  };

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
        .add(() => racine.current?.setAttribute("data-battement", ""), 3)
        .add(() => {
          etapes.current.depliee = true;
          montrer();
        }, 2.6);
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
      // Une fois la carte vivante là, on la manipule : elle ne penche plus.
      if (etapes.current.montree) return;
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
                        loading="eager"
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

        <div ref={vivante} className={styles.vivante}>
          <CarteVivante
            lieux={LIEUX}
            poignee={poignee}
            onPrete={() => {
              etapes.current.prete = true;
              montrer();
            }}
          />
          <span className={styles.creases} aria-hidden="true" />
          <div className={styles.lieux} data-lieux>
            {VILLES.map(({ nom, lieu }) => (
              <button
                key={nom}
                type="button"
                className={`${styles.lieu} verre`}
                aria-pressed={active === (lieu ? nom : null)}
                onClick={() => {
                  setActive(lieu ? nom : null);
                  poignee.current?.aller(lieu);
                }}
              >
                {nom}
              </button>
            ))}
          </div>
        </div>
      </div>
    </main>
  );
}
