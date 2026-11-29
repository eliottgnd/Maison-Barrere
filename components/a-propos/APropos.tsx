"use client";

import { useLayoutEffect, useRef } from "react";
import Image from "next/image";
import { gsap, SplitText, mouvementReduit, survolPossible } from "@/lib/gsap";
import { useEntree } from "@/components/menu/MenuProvider";
import Nav from "@/components/nav/Nav";
import Scene from "@/components/scene/Scene";
import papier from "@/assets/intro/papier.jpg";
import feuillet from "@/assets/a-propos/feuillet.jpg";
import logo from "@/assets/a-propos/logo.png";
import paysage from "@/assets/a-propos/paysage.jpg";
import juliette from "@/assets/a-propos/juliette.jpg";
import ecran from "@/assets/intro/ecran.jpg";
import { ARCHIVES } from "@/components/archives/donnees";
import {
  cocktailsTable,
  grenadeLait,
  julietteAtelier,
  matchaMur,
  verreSpirale,
  verresCouches,
  verresFenetre,
} from "@/lib/photos";
import Paquets, { Vignette, type Paquet } from "./Paquets";
import styles from "./a-propos.module.css";

/* Le manifeste : une feuille de classeur posée sur deux autres, sur une
   table noire.

   Les feuilles arrivent l'une après l'autre, puis le texte se lit ligne à
   ligne. Entre les mots, des vignettes : chacune garde un paquet de
   tirages qui sort quand on la survole ou qu'on la presse (voir
   Paquets.tsx). « l'ancienne maison » garde les photos que la maquette
   fait apparaître à son survol. Les feuilles de papier, elles, restent sur
   la table : elles ne sont là que pour la matière. */

const image = (slug: string) => ARCHIVES.find((a) => a.slug === slug)!.image;

const PAQUETS: Record<string, Paquet> = {
  maison: { id: "maison", images: [paysage, julietteAtelier, verresFenetre, juliette] },
  beauxArts: { id: "beaux-arts", images: [ecran, image("poissonnerie-kennedy"), image("exemple")] },
  verre: { id: "verre", images: [cocktailsTable, grenadeLait, verreSpirale, verresCouches, matchaMur] },
  marques: { id: "marques", images: [image("longchamp"), image("jonak"), image("bus-palladium"), image("iconic-house")] },
};

const PERFORATIONS = [
  { x: 23, y: 98 },
  { x: 20, y: 226 },
  { x: 23, y: 533 },
  { x: 23, y: 661 },
];

export default function APropos() {
  const racine = useRef<HTMLElement>(null);
  const texte = useRef<HTMLDivElement>(null);
  const entree = useRef<gsap.core.Timeline | null>(null);

  useLayoutEffect(() => {
    const ctx = gsap.context(() => {
      const lignes = SplitText.create(texte.current!.querySelectorAll("p"), {
        type: "lines",
        mask: "lines",
        linesClass: styles.ligne,
      });

      entree.current = gsap
        .timeline({ paused: true })
        .fromTo(
          "[data-feuille='dos']",
          { autoAlpha: 0, y: -70, rotation: -9 },
          { autoAlpha: 1, y: 0, rotation: 0, duration: 1.5, ease: "pose" },
        )
        .fromTo(
          "[data-feuille='feuillet']",
          { autoAlpha: 0, y: -50, rotation: 7 },
          { autoAlpha: 1, y: 0, rotation: 0, duration: 1.5, ease: "pose" },
          0.12,
        )
        .fromTo(
          "[data-feuille='page']",
          { autoAlpha: 0, y: 160, rotation: 3 },
          { autoAlpha: 1, y: 0, rotation: 0, duration: 1.4, ease: "pose" },
          0.26,
        )
        .from("[data-entete]", { autoAlpha: 0, y: 12, duration: 0.9, ease: "pose", stagger: 0.1 }, 0.85)
        .from(lignes.lines, { yPercent: 100, duration: 1, ease: "pose", stagger: 0.045 }, 0.95)
        .from(`.${styles.trou}`, { scale: 0.6, autoAlpha: 0, duration: 0.6, ease: "pose", stagger: 0.07 }, 0.9)
        .from("[data-logo]", { autoAlpha: 0, y: 10, duration: 1, ease: "pose" }, 1.5);

    }, racine);
    return () => ctx.revert();
  }, []);

  useEntree(() => {
    if (mouvementReduit()) entree.current?.progress(1);
    else entree.current?.play(0);
  });

  /* Les feuilles du dessous glissent un peu avec la souris. */
  useLayoutEffect(() => {
    if (!survolPossible() || mouvementReduit()) return;
    const ctx = gsap.context(() => {
      const couches = gsap.utils.toArray<HTMLElement>("[data-profondeur]").map((el) => ({
        p: Number(el.dataset.profondeur),
        x: gsap.quickTo(el, "x", { duration: 1.4, ease: "power3.out" }),
        y: gsap.quickTo(el, "y", { duration: 1.4, ease: "power3.out" }),
      }));
      const bouger = (e: PointerEvent) => {
        const dx = e.clientX / innerWidth - 0.5;
        const dy = e.clientY / innerHeight - 0.5;
        for (const c of couches) {
          c.x(dx * 22 * c.p);
          c.y(dy * 14 * c.p);
        }
      };
      addEventListener("pointermove", bouger);
      return () => removeEventListener("pointermove", bouger);
    }, racine);
    return () => ctx.revert();
  }, []);

  return (
    <main ref={racine} className={styles.apropos}>
      <h1 className="sr-only">A propos, manifeste</h1>
      <Nav fil={[{ titre: "A propos" }]} theme="sombre" />
      <Scene fluide>
        <div className={styles.pile}>
          <div className={styles.dos} data-feuille="dos" data-entree>
            <div className={styles.parallaxe} data-profondeur="1">
              <div className={styles.dosIncline}>
                <Image src={papier} alt="" fill sizes="(max-width: 767px) 100vw, 600px" className={styles.photo} />
              </div>
            </div>
          </div>
          <div className={styles.feuillet} data-feuille="feuillet" data-entree>
            <div className={styles.parallaxe} data-profondeur="0.55">
              <div className={styles.feuilletIncline}>
                <Image src={feuillet} alt="" fill sizes="(max-width: 767px) 100vw, 610px" className={styles.photo} />
              </div>
            </div>
          </div>

          <article className={styles.page} data-feuille="page" data-entree>
            <h2 className={styles.manifesto} data-entete>
              MANIFESTO
            </h2>
            <p className={styles.numero} data-entete>
              01
            </p>
            {/* La feuille elle-même, percée de quatre trous (voir la feuille
                de style) : on voit au travers celle du dessous et la table. */}
            <div className={styles.papier} aria-hidden="true" />
            {PERFORATIONS.map((p, i) => (
              <span
                key={p.y}
                className={styles.trou}
                style={{ "--px": `${p.x}px`, "--py": `${p.y}px`, "--pyp": `${(p.y / 789) * 100}%` } as React.CSSProperties}
                data-n={i}
                aria-hidden="true"
              />
            ))}

            <div ref={texte} className={styles.texte}>
              <p>
                Je m’appelle Juliette Barrère, et Maison Barrère porte le nom de notre maison de famille, celle où
                j’ai tous mes souvenirs, et que nous appelions simplement{" "}
                « l’ancienne maison »
                <Vignette paquet={PAQUETS.maison} label="Photos de l’ancienne maison" />.
              </p>
              <p data-espace>
                J’ai grandi dans le sud-ouest, entre une mère agricultrice et un père dans le transport. De là me
                vient le goût du geste concret, de la matière et des choses faites pour durer. J’ai fait mes armes
                aux Beaux-Arts <Vignette paquet={PAQUETS.beauxArts} label="Œuvres" /> près de Marseille, avant de me tourner vers le savoir-faire artisanal.
              </p>
              <p>
                Je crée du verre et de la vaisselle <Vignette paquet={PAQUETS.verre} label="Verres" /> sur mesure pour des restaurants, des hôtels, des particuliers et
                des dîners de marque. Je conçois aussi du mobilier en bois.
              </p>
              <p data-espace>
                Ce qui me tient à cœur, c’est de sortir de la standardisation. Chaque pièce est pensée pour dialoguer
                avec la personne qui l’utilise et le lieu qui l’accueille, à mi-chemin entre art contemporain et
                artisanat.
              </p>
              <p data-espace>
                Basée entre Marseille et Barcelone, je collabore avec des marques et des lieux comme Longchamp, Jonak
                ou Bus Palladium <Vignette paquet={PAQUETS.marques} label="Collaborations" />.
              </p>
            </div>

            <div className={styles.logo} data-logo>
              <Image src={logo} alt="Maison Barrere, Tableware & Furniture" fill sizes="174px" className={styles.photo} />
            </div>
          </article>
        </div>

      </Scene>
      <Paquets paquets={Object.values(PAQUETS)} zone={texte} lignes={`.${styles.ligne}`} />
    </main>
  );
}
