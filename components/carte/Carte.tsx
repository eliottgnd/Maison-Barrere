"use client";

import { useLayoutEffect, useRef, useState } from "react";
import Image from "next/image";
import { gsap, mouvementReduit, survolPossible } from "@/lib/gsap";
import { useEntree } from "@/components/menu/MenuProvider";
import Nav from "@/components/nav/Nav";
import carte from "@/assets/carte/carte.jpg";
import pli from "@/assets/carte/pli.svg";
import repere from "@/assets/carte/repere.svg";
import CarteVivante, { type Lieu, type Poignee } from "./CarteVivante";
import styles from "./carte.module.css";

/* Où nous trouver : une carte routière pliée en trois.

   Elle arrive fermée, à plat sur la table, et se déplie volet après volet ,
   les plis gardent leur ombre. Puis les deux ateliers, Marseille et
   Barcelone, tombent sur la carte et se mettent à battre.

   La carte est un objet : du grain de papier, l'ombre des plis, un reflet
   qui suit la lumière de la souris, une ombre portée sur la table. Au
   repos, elle est posée un peu de biais ; quand la souris s'en approche,
   on la prend en main et elle se redresse face à soi.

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
     qu'elle-même est chargée, dans l'ordre où les deux arrivent. */
  const montrer = () => {
    const e = etapes.current;
    if (!e.depliee || !e.prete || e.montree) return;
    e.montree = true;
    const v = vivante.current;
    const c = cadre.current;
    if (!v || !c) return;
    poignee.current?.recadrer();
    const tl = gsap.timeline();
    tl.fromTo(v, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.9, ease: "power2.inOut" }, 0.1)
      // La carte imprimée s'efface derrière : ses repères, posés en 3D, ne
      // doivent pas reparaître devant la carte vivante.
      .set(plan.current, { autoAlpha: 0 }, 1)
      .fromTo("[data-lieux]", { autoAlpha: 0, y: 10 }, { autoAlpha: 1, y: 0, duration: 0.8, ease: "pose" }, 0.6);
    // Au téléphone, la bande de 925 × 386 est trop basse pour s'y promener :
    // la carte s'agrandit en hauteur.
    if (innerWidth < 768) {
      tl.set(c, { aspectRatio: "auto", height: c.clientHeight }, 0.9).to(
        c,
        {
          height: Math.min(innerHeight * 0.62, 560),
          duration: 1,
          ease: "bascule",
          onUpdate: () => poignee.current?.redimensionner(),
          onComplete: () => poignee.current?.recadrer(),
        },
        0.9,
      );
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
        .fromTo("[data-volet='gauche']", { rotationY: 178 }, { rotationY: 0, duration: 1.3, ease: "bascule" }, 0.75)
        .fromTo("[data-volet='droite']", { rotationY: -176 }, { rotationY: 0, duration: 1.3, ease: "bascule" }, 1.1)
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
        }, 2.6)
        .add(() => dispatchEvent(new Event("maison:carte-posee")), 2.9);
    }, racine);
    return () => ctx.revert();
  }, []);

  useEntree(() => {
    if (mouvementReduit()) entree.current?.progress(1);
    else entree.current?.play(0);
  });

  /* La carte comme un objet sur la table : posée de biais au repos, elle
     se redresse quand on la prend (souris dessus), et un reflet suit la
     lumière. Pas d'inclinaison au doigt : on y manipule la carte. */
  useLayoutEffect(() => {
    const c = cadre.current;
    const sol = racine.current?.querySelector<HTMLElement>("[data-ombre-sol]");
    if (!c || !sol) return;
    if (!survolPossible() || mouvementReduit() || innerWidth < 768) return;
    const REPOS = { rotationX: 16, rotationZ: -1.4, rotationY: 0, y: 6, scale: 1 };
    const EN_MAIN = { rotationX: 0, rotationZ: 0, rotationY: 0, y: -6, scale: 1.015 };
    let tenue = false;
    let pose = false;
    const ry = gsap.quickTo(c, "rotationY", { duration: 1.1, ease: "power3.out" });

    const poser = () => {
      pose = true;
      gsap.to(c, { ...REPOS, duration: 1.4, ease: "pose" });
      gsap.to(sol, { opacity: 0.9, scaleX: 0.96, y: 0, filter: "blur(16px)", duration: 1.4, ease: "pose" });
    };
    const prendre = () => {
      if (!pose) return;
      tenue = true;
      gsap.to(c, { ...EN_MAIN, duration: 0.8, ease: "pose", overwrite: "auto" });
      gsap.to(sol, { opacity: 0.55, scaleX: 1.04, y: 22, filter: "blur(28px)", duration: 0.8, ease: "pose" });
    };
    const lacher = () => {
      if (!pose) return;
      tenue = false;
      gsap.to(c, { ...REPOS, duration: 1.1, ease: "pose", overwrite: "auto" });
      gsap.to(sol, { opacity: 0.9, scaleX: 0.96, y: 0, filter: "blur(16px)", duration: 1.1, ease: "pose" });
    };
    const bouger = (e: PointerEvent) => {
      const r = c.getBoundingClientRect();
      c.style.setProperty("--lx", `${((e.clientX - r.left) / r.width) * 100}%`);
      c.style.setProperty("--ly", `${((e.clientY - r.top) / r.height) * 100}%`);
      if (pose && !tenue) ry((e.clientX / innerWidth - 0.5) * 6);
    };
    addEventListener("pointermove", bouger);
    c.addEventListener("pointerenter", prendre);
    c.addEventListener("pointerleave", lacher);
    addEventListener("maison:carte-posee", poser);
    return () => {
      removeEventListener("pointermove", bouger);
      c.removeEventListener("pointerenter", prendre);
      c.removeEventListener("pointerleave", lacher);
      removeEventListener("maison:carte-posee", poser);
      gsap.killTweensOf([c, sol]);
    };
  }, []);

  return (
    <main ref={racine} className={styles.page}>
      <h1 className="sr-only">Où nous trouver</h1>
      <Nav fil={[{ titre: "Où nous trouver" }]} />

      <div className={styles.socle}>
        <div className={styles.ombreSol} data-ombre-sol aria-hidden="true" />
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
                          alt={
                            v.cote === "centre" ? "Carte de la France et de l’Espagne, de Barcelone à Marseille" : ""
                          }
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
                    aria-label={`Atelier, ${r.ville}`}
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
          </div>

          {/* La matière du papier, par-dessus la carte imprimée comme la vivante :
            le grain, l'ombre des plis, le reflet. */}
          <div className={styles.matiere} aria-hidden="true" />
          <div className={styles.reflet} aria-hidden="true" />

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
