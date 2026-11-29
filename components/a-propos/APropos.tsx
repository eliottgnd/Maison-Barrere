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
import perforation from "@/assets/a-propos/perforation.svg";
import paysage from "@/assets/a-propos/paysage.jpg";
import juliette from "@/assets/a-propos/juliette.jpg";
import styles from "./a-propos.module.css";

/* Le manifeste : une feuille de classeur posée sur deux autres, sur une
   table noire.

   Les feuilles arrivent l'une après l'autre, puis le texte se lit ligne à
   ligne. « l'ancienne maison » est un souvenir : le survoler fait glisser
   trois photos sur la feuille — la maison, un papier, Juliette — qui
   repartent quand la souris s'en va. Au doigt, un toucher les montre et un
   second les range. */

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
  const souvenir = useRef<gsap.core.Timeline | null>(null);
  const visible = useRef(false);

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
        .from("[data-perforation]", { scale: 0, autoAlpha: 0, duration: 0.7, ease: "back.out(2)", stagger: 0.08 }, 1)
        .from("[data-logo]", { autoAlpha: 0, y: 10, duration: 1, ease: "pose" }, 1.5);

      /* Les trois photos du souvenir. */
      souvenir.current = gsap
        .timeline({ paused: true })
        .set("[data-souvenirs]", { autoAlpha: 1 })
        .fromTo(
          "[data-photo]",
          {
            autoAlpha: 0,
            x: (i: number) => [180, 120, -60][i],
            y: (i: number) => [220, 300, 320][i],
            rotation: (i: number) => [14, -10, -22][i],
            scale: 0.82,
          },
          { autoAlpha: 1, x: 0, y: 0, rotation: 0, scale: 1, duration: 0.95, ease: "pose", stagger: 0.075 },
        );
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

  const montrer = (oui: boolean) => {
    if (visible.current === oui) return;
    visible.current = oui;
    const s = souvenir.current;
    if (!s) return;
    if (mouvementReduit()) s.progress(oui ? 1 : 0);
    else if (oui) s.timeScale(1).play();
    else s.timeScale(1.8).reverse();
  };

  /* Le souvenir peut être coupé en deux par le passage à la ligne : on
     écoute donc le texte entier, et on teste l'élément sous le pointeur. */
  const dansSouvenir = (cible: EventTarget | null) =>
    cible instanceof Element && cible.closest("[data-souvenir]") !== null;

  return (
    <main
      ref={racine}
      className={styles.apropos}
      onPointerDown={(e) => {
        // Toucher ailleurs que sur le souvenir range les photos.
        if (e.pointerType !== "mouse" && visible.current && !dansSouvenir(e.target)) montrer(false);
      }}
    >
      <h1 className="sr-only">A propos — Manifeste</h1>
      <Nav fil={[{ titre: "A propos", info: "Manifeste · 01" }]} theme="sombre" />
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
            {PERFORATIONS.map((p) => (
              <Image
                key={p.y}
                src={perforation}
                alt=""
                width={30}
                height={30}
                className={styles.perforation}
                style={{ "--px": `${p.x}px`, "--py": `${p.y}px`, "--pyp": `${(p.y / 789) * 100}%` } as React.CSSProperties}
                data-perforation
              />
            ))}

            <div
              ref={texte}
              className={styles.texte}
              onPointerOver={(e) => e.pointerType === "mouse" && dansSouvenir(e.target) && montrer(true)}
              onPointerOut={(e) => e.pointerType === "mouse" && !dansSouvenir(e.relatedTarget) && montrer(false)}
              onPointerUp={(e) => {
                // Au doigt (ou au stylet), un toucher montre, un second range.
                if (e.pointerType !== "mouse" && dansSouvenir(e.target)) montrer(!visible.current);
              }}
            >
              <p>
                Je m’appelle Juliette Barrère, et Maison Barrère porte le nom de notre maison de famille, celle où
                j’ai tous mes souvenirs, et que nous appelions simplement{" "}
                <span className={styles.souvenir} data-souvenir>
                  « l’ancienne maison »
                </span>
                .
              </p>
              <p data-espace>
                J’ai grandi dans le sud-ouest, entre une mère agricultrice et un père dans le transport. De là me
                vient le goût du geste concret, de la matière et des choses faites pour durer. J’ai fait mes armes
                aux Beaux-Arts près de Marseille, avant de me tourner vers le savoir-faire artisanal.
              </p>
              <p>
                Je crée du verre et de la vaisselle sur mesure pour des restaurants, des hôtels, des particuliers et
                des dîners de marque. Je conçois aussi du mobilier en bois.
              </p>
              <p data-espace>
                Ce qui me tient à cœur, c’est de sortir de la standardisation. Chaque pièce est pensée pour dialoguer
                avec la personne qui l’utilise et le lieu qui l’accueille, à mi-chemin entre art contemporain et
                artisanat.
              </p>
              <p data-espace>
                Basée entre Marseille et Barcelone, je collabore avec des marques et des lieux comme Longchamp, Jonak
                ou Bus Palladium.
              </p>
            </div>

            <div className={styles.logo} data-logo>
              <Image src={logo} alt="Maison Barrere — Tableware & Furniture" fill sizes="174px" className={styles.photo} />
            </div>
          </article>
        </div>

        <div className={styles.souvenirs} data-souvenirs aria-hidden="true">
          <div className={styles.paysage} data-photo>
            <Image src={paysage} alt="" fill sizes="400px" quality={90} className={styles.photo} />
          </div>
          <div className={styles.papierPhoto} data-photo>
            <div className={styles.papierIncline}>
              <Image src={papier} alt="" fill sizes="300px" className={styles.photo} />
            </div>
          </div>
          <div className={styles.juliette} data-photo>
            <div className={styles.julietteIncline}>
              <Image src={juliette} alt="" fill sizes="300px" quality={90} className={styles.photo} />
            </div>
          </div>
        </div>
      </Scene>
    </main>
  );
}
