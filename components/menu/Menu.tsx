"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import Image, { type StaticImageData } from "next/image";
import { usePathname, useRouter } from "next/navigation";
import { gsap, mouvementReduit } from "@/lib/gsap";
import { PAGES } from "@/lib/pages";
import { useMenu } from "./MenuProvider";
import jonak from "@/assets/archives/jonak.jpg";
import longchamp from "@/assets/archives/longchamp.jpg";
import bus from "@/assets/archives/bus-palladium.jpg";
import iconic from "@/assets/archives/iconic-house.jpg";
import poissonnerie from "@/assets/archives/poissonnerie-kennedy.jpg";
import maigo from "@/assets/archives/maigo.jpg";
import juliette from "@/assets/a-propos/juliette.jpg";
import paysage from "@/assets/a-propos/paysage.jpg";
import carte from "@/assets/carte/carte.jpg";
import fumee from "@/assets/contact/verre.jpg";
import {
  cocktailsTable,
  grenadeBlanc,
  grenadeLait,
  julietteAtelier,
  matchaTable,
  verreFourrure,
  verreGris,
  verrePierre,
  verreSatin,
  verreSatinDeux,
  verreSpirale,
  verreTige,
  verresFenetre,
  verresOcre,
  verresTorsades,
} from "@/lib/photos";
import styles from "./menu.module.css";

/* La page de choix : une planche d'archives et une étiquette.

   D'après les planches de la maison (le dossier « Maison Barrere » sur
   Cosmos) : une grille de petits tirages sur papier crème, comme un
   catalogue de musée, et au milieu une étiquette de coton blanc à la
   manière de Margiela, avec les quatre pièces numérotées et la rangée de
   chiffres 0 à 23 en pied.

   Survoler une pièce entoure son numéro au crayon (dans la liste et dans la
   rangée), et allume ses tirages dans la planche pendant que les autres
   s'effacent.

   Elle s'ouvre une fois, au bout de l'intro (voir Accueil.tsx) : la grille
   jaillit du centre, là où le cadre des tirages vient de se refermer. Elle
   ne se démonte jamais : posée sous la mise en page, elle attend, inerte. */

const TIRAGES: Record<string, StaticImageData[]> = {
  "/archives": [jonak, longchamp, maigo, iconic, bus, matchaTable, grenadeBlanc, poissonnerie],
  "/a-propos": [
    julietteAtelier,
    verresTorsades,
    cocktailsTable,
    verresFenetre,
    grenadeLait,
    verreGris,
    juliette,
    verreSpirale,
    verresOcre,
    matchaTable,
  ],
  "/ou-nous-trouver": [carte, verreFourrure, verrePierre, paysage],
  "/contact": [verreSatin, fumee, verreTige, verreSatinDeux],
};

/* La planche : 8 colonnes, 5 rangées, chaque case rattachée à une pièce. */
const COLONNES = 8;
const RANGEES = 5;
const ORDRE = ["/a-propos", "/archives", "/contact", "/a-propos", "/ou-nous-trouver", "/archives", "/a-propos", "/contact"];
const PLANCHE = Array.from({ length: COLONNES * RANGEES }, (_, n) => {
  const piece = ORDRE[(n * 5 + Math.floor(n / COLONNES)) % ORDRE.length];
  const images = TIRAGES[piece];
  return { piece, image: images[(n * 3) % images.length] };
});

/* Le cercle de crayon autour d'un numéro : un peu de travers, qui ne se
   referme pas tout à fait. */
const CERCLE = "M27 6c-9-3-21 1-23 11-2 9 6 16 15 16 10 0 17-6 16-15-1-6-6-10-12-11";

export default function Menu() {
  const { ouvert, destination, fermer, naviguer } = useMenu();
  const router = useRouter();
  const chemin = usePathname();
  const racine = useRef<HTMLDivElement>(null);
  const dejaOuvert = useRef(false);
  const retourFocus = useRef<HTMLElement | null>(null);
  const [survolee, setSurvolee] = useState<string | null>(null);

  useLayoutEffect(() => {
    gsap.set(racine.current, { autoAlpha: 0 });
    gsap.set(racine.current!.querySelectorAll("[data-cercle]"), { drawSVG: "0%" });
  }, []);

  /* Ouverture et fermeture. */
  useEffect(() => {
    const el = racine.current;
    if (!el) return;
    const q = (s: string) => Array.from(el.querySelectorAll<HTMLElement>(s));
    const cases = q("[data-case]");
    const lignes = q("[data-ligne]");
    const reduit = mouvementReduit();

    if (ouvert) {
      dejaOuvert.current = true;
      retourFocus.current = document.activeElement as HTMLElement | null;
      document.documentElement.style.overflow = "hidden";
      for (const p of PAGES) router.prefetch(p.href);
      const tl = gsap.timeline({
        onComplete: () => el.querySelector<HTMLElement>("[data-ligne] a")?.focus({ preventScroll: true }),
      });
      if (reduit) {
        tl.set(el, { autoAlpha: 1 }).set([...cases, ...lignes, "[data-etiquette]", "[data-pied]"], { autoAlpha: 1 });
      } else {
        tl.set(el, { autoAlpha: 1 })
          .fromTo(
            cases,
            { autoAlpha: 0, scale: 0.2 },
            {
              autoAlpha: 1,
              scale: 1,
              duration: 0.9,
              ease: "pose",
              stagger: { each: 0.018, from: "center", grid: [RANGEES, COLONNES] },
            },
            0,
          )
          .fromTo(
            "[data-etiquette]",
            { autoAlpha: 1, clipPath: "inset(50% 0% 50% 0%)" },
            { clipPath: "inset(0% 0% 0% 0%)", duration: 0.9, ease: "bascule" },
            0.3,
          )
          .fromTo(lignes, { autoAlpha: 0, y: 18 }, { autoAlpha: 1, y: 0, duration: 0.8, ease: "pose", stagger: 0.06 }, 0.6)
          .fromTo("[data-pied]", { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.6 }, 0.9);
      }
      return () => {
        tl.kill();
      };
    }

    if (!dejaOuvert.current) return;
    document.documentElement.style.removeProperty("overflow");
    const tl = gsap.timeline();
    if (reduit) tl.set(el, { autoAlpha: 0 });
    else
      tl.to(lignes, { autoAlpha: 0, y: -12, duration: 0.3, ease: "power2.in", stagger: 0.03 })
        .to(cases, { autoAlpha: 0, scale: 0.6, duration: 0.4, ease: "power2.in", stagger: { each: 0.008, from: "edges" } }, 0)
        .to(el, { autoAlpha: 0, duration: 0.45, ease: "power1.inOut" }, 0.25);
    const f = retourFocus.current;
    if (f && document.contains(f)) f.focus({ preventScroll: true });
    return () => {
      tl.kill();
    };
  }, [ouvert, router]);

  /* Une pièce choisie : ses tirages restent un instant, le reste se range,
     puis la navigation part. */
  useEffect(() => {
    if (!destination) return;
    const el = racine.current;
    const partir = () => dispatchEvent(new CustomEvent("maison:partir", { detail: destination }));
    if (!el || mouvementReduit()) {
      partir();
      return;
    }
    const q = (s: string) => Array.from(el.querySelectorAll<HTMLElement>(s));
    const tl = gsap
      .timeline({ onComplete: partir })
      .to(q(`[data-case]:not([data-piece="${destination}"])`), { autoAlpha: 0, scale: 0.5, duration: 0.35, ease: "power2.in", stagger: { each: 0.006, from: "random" } })
      .to(q("[data-ligne]"), { autoAlpha: 0, y: -10, duration: 0.3, ease: "power2.in", stagger: 0.03 }, 0)
      .to(q(`[data-case][data-piece="${destination}"]`), { scale: 1.4, duration: 0.45, ease: "pose" }, 0.1);
    return () => {
      tl.kill();
    };
  }, [destination]);

  /* Échap referme. */
  useEffect(() => {
    if (!ouvert) return;
    const touche = (e: KeyboardEvent) => {
      if (e.key === "Escape") fermer();
    };
    addEventListener("keydown", touche);
    return () => removeEventListener("keydown", touche);
  }, [ouvert, fermer]);

  /* Le crayon : il entoure le numéro survolé, dans la liste et la rangée. */
  useEffect(() => {
    const el = racine.current;
    if (!el) return;
    const traits = Array.from(el.querySelectorAll<SVGPathElement>("[data-cercle]"));
    const d = mouvementReduit() ? 0 : 1;
    for (const t of traits) {
      const oui = survolee !== null && t.dataset.cercle === survolee;
      gsap.to(t, { drawSVG: oui ? "100%" : "0%", duration: (oui ? 0.5 : 0.25) * d, ease: oui ? "power2.out" : "power2.in", overwrite: true });
    }
  }, [survolee]);

  const actif = ouvert ? survolee : null;

  return (
    <div
      ref={racine}
      className={styles.menu}
      role="dialog"
      aria-modal="true"
      aria-label="Menu"
      aria-hidden={!ouvert}
      inert={!ouvert}
      data-survol={actif ?? undefined}
    >
      {/* La planche d'archives. */}
      <div className={styles.planche} aria-hidden="true">
        {PLANCHE.map((c, n) => (
          <div
            key={n}
            className={styles.case}
            data-case
            data-piece={c.piece}
            data-allumee={actif === c.piece ? "" : undefined}
          >
            <Image src={c.image} alt="" fill sizes="64px" className={styles.image} />
          </div>
        ))}
      </div>

      {/* L'étiquette. */}
      <div className={styles.etiquette} data-etiquette>
        <p className={styles.marque} data-ligne>
          <span>Maison Barrere</span>
          <span>Marseille · Barcelone</span>
        </p>

        <nav aria-label="Pièces de la maison">
          <ol className={styles.pieces}>
            {PAGES.map((p, i) => {
              const ici = chemin === p.href || chemin.startsWith(`${p.href}/`);
              return (
                <li key={p.href} data-ligne>
                  <a
                    href={p.href}
                    className={styles.piece}
                    aria-current={ici ? "page" : undefined}
                    onPointerEnter={() => setSurvolee(p.href)}
                    onPointerLeave={() => setSurvolee((s) => (s === p.href ? null : s))}
                    onFocus={(e) => e.currentTarget.matches(":focus-visible") && setSurvolee(p.href)}
                    onBlur={() => setSurvolee((s) => (s === p.href ? null : s))}
                    onClick={(e) => {
                      e.preventDefault();
                      naviguer(p.href);
                    }}
                  >
                    <span className={styles.numero} aria-hidden="true">
                      {i + 1}
                      <svg className={styles.cercle} viewBox="0 0 40 38" fill="none">
                        <path data-cercle={p.href} d={CERCLE} />
                      </svg>
                    </span>
                    <span className={styles.titre}>{p.titre}</span>
                  </a>
                </li>
              );
            })}
          </ol>
        </nav>

        {/* La rangée de chiffres, comme sur l'étiquette de la maison Margiela. */}
        <p className={styles.chiffres} aria-hidden="true" data-ligne>
          {Array.from({ length: 24 }, (_, n) => {
            const p = PAGES[n - 1];
            return (
              <span key={n} className={styles.chiffre}>
                {n}
                {p && (
                  <svg className={styles.cercleChiffre} viewBox="0 0 40 38" fill="none">
                    <path data-cercle={p.href} d={CERCLE} />
                  </svg>
                )}
              </span>
            );
          })}
        </p>
      </div>

      <div className={styles.pied} data-pied>
        <span>Tableware &amp; Furniture</span>
        {/* Le crédit : absent de l'accueil, il paraît après l'intro. */}
        <a href="https://ashenstar.fr" target="_blank" rel="noreferrer" className={`${styles.insta} ${styles.credit}`}>
          Designé par ashenstar.fr
        </a>
        <a href="https://instagram.com/maison_barrere" target="_blank" rel="noreferrer" className={styles.insta}>
          Instagram ↗
        </a>
      </div>
    </div>
  );
}
