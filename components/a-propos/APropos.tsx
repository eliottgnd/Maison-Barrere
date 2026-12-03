"use client";

import { Fragment, useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import Image, { type StaticImageData } from "next/image";
import Link from "next/link";
import { gsap, mouvementReduit, survolPossible } from "@/lib/gsap";
import { useEntree } from "@/components/menu/MenuProvider";
import Nav from "@/components/nav/Nav";
import Credit from "@/components/credit/Credit";
import logo from "@/assets/a-propos/logo.png";
import paysage from "@/assets/a-propos/paysage.jpg";
import juliette from "@/assets/a-propos/juliette.jpg";
import {
  bagues,
  carafeStriee,
  verreArgentique,
  verrePlateau,
  verreTabouret,
  verreVague,
  verresMiroir,
} from "@/lib/photos";
import styles from "./a-propos.module.css";

/* Le manifeste, comme un livre.

   D'après les inspirations envoyées par Juliette : un livre de poésie
   ouvert sur la table, des pages blanches presque vides, le texte posé en
   cascade comme dans « Un coup de dés » de Mallarmé, des pages de photo, les numéros de page en pied. La typographie reste
   celle du reste du site, SF Pro ; les flèches sont nues, sans bordure.

   Le livre se feuillette : un clic sur la page de droite (ou la flèche →)
   tourne la page, un clic sur celle de gauche revient. Au téléphone, les
   pages se suivent simplement, l'une sous l'autre. */

/* --- Le contenu des pages ---------------------------------------------- */

type Ligne = {
  t: React.ReactNode;
  x: number; // en % de la largeur de la page
  y: number; // en % de la hauteur
  style?: "cap" | "grand" | "italique";
};

type Page =
  | { type: "texte"; lignes: Ligne[]; photo?: { image: StaticImageData; x: number; y: number; largeur: number; legende?: string } }
  | { type: "photo"; image: StaticImageData; legende: string; titre: string }
  | { type: "polaroid"; image: StaticImageData; legende: string }
  | { type: "planche"; titre: string; photos: { image: StaticImageData; x: number; y: number; largeur: number; alt: string }[] }
  | { type: "titre" }
  | { type: "colophon" };

const lien = (href: string, texte: string) => (
  <Link href={href} className={styles.lien} data-lien>
    {texte}
  </Link>
);

const PAGES: Page[] = [
  { type: "titre" },
  {
    type: "texte",
    lignes: [
      { t: "Je m’appelle", x: 14, y: 18, style: "cap" },
      { t: "Juliette Barrère,", x: 30, y: 23 },
      { t: "et Maison Barrère", x: 22, y: 32 },
      { t: "porte le nom", x: 42, y: 36 },
      { t: "de notre maison de famille,", x: 30, y: 45 },
      { t: "celle où j’ai tous mes souvenirs,", x: 38, y: 49.5 },
      { t: "et que nous appelions", x: 24, y: 60 },
      { t: "simplement", x: 62, y: 64 },
    ],
  },
  {
    type: "texte",
    lignes: [{ t: "« l’ancienne maison »", x: 9, y: 22, style: "cap" }],
    photo: { image: paysage, x: 30, y: 36, largeur: 46, legende: "l’ancienne maison" },
  },
  {
    type: "texte",
    lignes: [
      { t: "J’ai grandi dans le sud-ouest,", x: 16, y: 20 },
      { t: "entre une mère agricultrice", x: 16, y: 24 },
      { t: "et un père dans le transport.", x: 16, y: 28 },
      { t: "De là me vient", x: 44, y: 42 },
      { t: "le goût du geste concret,", x: 50, y: 46 },
      { t: "de la matière", x: 58, y: 50 },
      { t: "et des choses faites pour durer.", x: 30, y: 60 },
    ],
  },
  { type: "polaroid", image: juliette, legende: "Juliette Barrère" },
  {
    type: "texte",
    lignes: [
      { t: "J’ai fait mes armes", x: 14, y: 14 },
      { t: "aux Beaux-Arts", x: 30, y: 19, style: "cap" },
      { t: "près de Marseille,", x: 44, y: 24 },
      { t: "avant de me tourner", x: 16, y: 36 },
      { t: "vers le savoir-faire", x: 30, y: 40.5 },
      { t: "artisanal.", x: 52, y: 45 },
    ],
    photo: { image: verreArgentique, x: 48, y: 56, largeur: 32 },
  },
  {
    type: "planche",
    titre: "Beaux-Arts",
    photos: [
      { image: verreTabouret, x: 10, y: 13, largeur: 40, alt: "Un verre à pied ondulé sur un tabouret noir" },
      { image: carafeStriee, x: 54, y: 30, largeur: 35, alt: "Une carafe striée" },
      { image: verreVague, x: 18, y: 58, largeur: 33, alt: "Un verre de vin au pied en vague" },
    ],
  },
  {
    type: "planche",
    titre: "Le verre",
    photos: [
      { image: verresMiroir, x: 11, y: 13, largeur: 50, alt: "Des verres soufflés posés sur un miroir" },
      { image: bagues, x: 50, y: 55, largeur: 37, alt: "Des bagues de verre serties d’or et d’argent" },
    ],
  },
  {
    type: "texte",
    lignes: [
      { t: "Je crée", x: 14, y: 18, style: "cap" },
      { t: "du verre", x: 30, y: 22 },
      { t: "et de la vaisselle sur mesure", x: 20, y: 30 },
      { t: "pour des restaurants,", x: 46, y: 36 },
      { t: "des hôtels,", x: 58, y: 40 },
      { t: "des particuliers", x: 40, y: 46 },
      { t: "et des dîners de marque.", x: 26, y: 52 },
      { t: "Je conçois aussi", x: 16, y: 68 },
      { t: "du mobilier en bois.", x: 34, y: 72 },
    ],
  },
  {
    type: "texte",
    lignes: [
      { t: "Ce qui me tient à cœur,", x: 18, y: 28 },
      { t: "c’est de sortir", x: 40, y: 34 },
      { t: "de la", x: 62, y: 42 },
      { t: "standardisation.", x: 14, y: 50, style: "grand" },
    ],
  },
  {
    type: "texte",
    lignes: [
      { t: "Chaque pièce est pensée", x: 12, y: 22 },
      { t: "pour dialoguer", x: 34, y: 26.5 },
      { t: "avec la personne qui l’utilise", x: 20, y: 34 },
      { t: "et le lieu qui l’accueille,", x: 40, y: 38.5 },
      { t: "à mi-chemin", x: 28, y: 52 },
      { t: "entre art contemporain", x: 42, y: 56.5 },
      { t: "et artisanat.", x: 62, y: 61, style: "italique" },
    ],
  },
  { type: "photo", image: verrePlateau, legende: "Sur un plateau de bois", titre: "Sur la table" },
  {
    type: "texte",
    lignes: [
      { t: "Basée entre Marseille et Barcelone,", x: 12, y: 20 },
      { t: "je collabore", x: 40, y: 25 },
      { t: "avec des marques et des lieux comme", x: 16, y: 33 },
      { t: lien("/archives/longchamp", "Longchamp"), x: 52, y: 43, style: "cap" },
      { t: lien("/archives/jonak", "Jonak"), x: 34, y: 48, style: "cap" },
      { t: lien("/archives/bus-palladium", "Bus Palladium"), x: 56, y: 53, style: "cap" },
      { t: lien("/archives", "Toutes les archives →"), x: 20, y: 72, style: "italique" },
    ],
  },
  { type: "colophon" },
];

/* Les feuilles : chaque feuille porte une page au recto (à droite) et la
   suivante au verso (à gauche, une fois tournée). */
const FEUILLES = Array.from({ length: PAGES.length / 2 }, (_, i) => ({ recto: 2 * i, verso: 2 * i + 1 }));
const N = FEUILLES.length;

/* Le logo d'origine de la maison, tel quel. */
function Logo({ className }: { className?: string }) {
  return (
    <div className={className}>
      <Image src={logo} alt="Maison Barrere, Tableware & Furniture" fill sizes="240px" className={styles.logoImage} />
    </div>
  );
}

function FlecheLivre({ sens }: { sens: 1 | -1 }) {
  return (
    <svg className={styles.icone} width="22" height="12" viewBox="0 0 22 12" fill="none" aria-hidden="true" style={sens === -1 ? { scale: "-1 1" } : undefined}>
      <path d="M1 6h19" stroke="currentColor" strokeWidth="1.1" strokeLinecap="round" />
      <path d="M15 1.2 20.2 6 15 10.8" stroke="currentColor" strokeWidth="1.1" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function Contenu({ n }: { n: number }) {
  const p = PAGES[n];
  const numero = String(n + 1).padStart(2, "0");
  const cote = n % 2 === 0 ? "droite" : "gauche";

  let corps: React.ReactNode = null;
  if (p.type === "titre") {
    corps = (
      <>
        <p className={styles.titreLivre} data-ligne>
          Maison Barrere
        </p>
        <p className={styles.sousTitre} data-ligne>
          manifeste
        </p>
        <p className={styles.lieuxLivre} data-ligne>
          Marseille · Barcelone
        </p>
        <p className={styles.indice} data-ligne aria-hidden="true">
          tourner la page →
        </p>
      </>
    );
  } else if (p.type === "colophon") {
    corps = (
      <>
        <Logo className={styles.logoLivre} />
        <p className={styles.colophon}>
          Verre, vaisselle sur mesure
          <br />
          et mobilier en bois.
        </p>
        <p className={styles.colophonBas}>{lien("/contact", "Écrire à l’atelier")}</p>
      </>
    );
  } else if (p.type === "polaroid") {
    /* Toute la page est un polaroid : le tirage carré, la marge épaisse en
       bas, et la légende écrite dedans. */
    corps = (
      <figure className={styles.polaroid} data-ligne>
        <div className={styles.polaroidImage}>
          <Image src={p.image} alt={p.legende} fill sizes="(max-width: 767px) 80vw, 34vw" quality={90} className={styles.photo} />
        </div>
        <figcaption>{p.legende}</figcaption>
      </figure>
    );
  } else if (p.type === "planche") {
    corps = (
      <>
        <p className={styles.enTete}>{p.titre}</p>
        {p.photos.map((f, i) => (
          <div
            key={i}
            className={styles.planchePhoto}
            style={{ left: `${f.x}%`, top: `${f.y}%`, width: `${f.largeur}%`, aspectRatio: `${f.image.width} / ${f.image.height}` }}
            data-ligne
          >
            <Image src={f.image} alt={f.alt} fill sizes="(max-width: 767px) 50vw, 16vw" className={styles.photo} />
          </div>
        ))}
      </>
    );
  } else if (p.type === "photo") {
    corps = (
      <>
        <p className={styles.enTete}>
          {p.titre}
        </p>
        <div className={styles.tirage}>
          <Image src={p.image} alt={p.legende} fill sizes="(max-width: 767px) 60vw, 20vw" className={styles.photo} />
        </div>
        <p className={styles.legende}>
          {p.legende}
        </p>
      </>
    );
  } else {
    corps = (
      <>
        {p.lignes.map((l, i) => (
          <p
            key={i}
            className={`${styles.ligne} ${l.style ? styles[l.style] : ""}`}
            style={{ left: `${l.x}%`, top: `${l.y}%` }}
            data-ligne
          >
            {l.t}
          </p>
        ))}
        {p.photo && (
          <figure className={styles.vignette} style={{ left: `${p.photo.x}%`, top: `${p.photo.y}%`, width: `${p.photo.largeur}%` }} data-ligne>
            <div className={styles.vignetteImage} style={{ aspectRatio: `${p.photo.image.width} / ${p.photo.image.height}` }}>
              <Image src={p.photo.image} alt={p.photo.legende ?? ""} fill sizes="(max-width: 767px) 50vw, 18vw" className={styles.photo} />
            </div>
            {p.photo.legende && <figcaption>{p.photo.legende}</figcaption>}
          </figure>
        )}
      </>
    );
  }

  return (
    <div
      className={styles.contenu}
      data-type={p.type}
      data-cote={cote}
    >
      {corps}
      {p.type !== "titre" && (
        <span className={styles.folio}>
          {numero}
        </span>
      )}
    </div>
  );
}

/* Au téléphone : le livre fermé sur une seule page, qu'on tourne d'un
   glissement du doigt (ou d'une touche sur le bord). Deux calques : la page
   du dessus tourne autour de la reliure et découvre celle du dessous. Une
   invitation (main qui glisse, coin corné) reste jusqu'à la première page
   tournée. */
function LivreMobile() {
  const [haut, setHaut] = useState(0); // la page du dessus
  const [bas, setBas] = useState(0); // la page du dessous
  const [vue, setVue] = useState(false); // une page a déjà été tournée
  const dessus = useRef<HTMLDivElement>(null);
  const occupe = useRef(false);
  const mode = useRef<"suivant" | "retour" | null>(null);
  const depart = useRef<{ x: number; y: number } | null>(null);
  const total = PAGES.length;

  const d = () => (mouvementReduit() ? 0.01 : 1);
  const ombre = () => dessus.current?.querySelector("[data-ombre-tour]") ?? null;

  /* Après chaque changement de page du dessus : soit on remet la page à
     plat (elle vient d'être tournée), soit on la fait revenir. */
  useLayoutEffect(() => {
    const el = dessus.current;
    if (!el) return;
    if (mode.current === "suivant") {
      mode.current = null;
      gsap.set(el, { rotationY: 0 });
      gsap.set(ombre(), { opacity: 0 });
      occupe.current = false;
    } else if (mode.current === "retour") {
      mode.current = null;
      gsap.set(el, { rotationY: -118 });
      gsap
        .timeline({
          onComplete: () => {
            setBas(haut);
            occupe.current = false;
          },
        })
        .to(el, { rotationY: 0, duration: 0.85 * d(), ease: "bascule" }, 0)
        .fromTo(ombre(), { opacity: 1 }, { opacity: 0, duration: 0.85 * d(), ease: "power1.out" }, 0);
    }
  }, [haut]);

  const suivante = () => {
    if (occupe.current || haut >= total - 1) return;
    occupe.current = true;
    setVue(true);
    setBas(haut + 1);
    requestAnimationFrame(() => {
      gsap
        .timeline({
          onComplete: () => {
            mode.current = "suivant";
            setHaut(haut + 1);
          },
        })
        .to(dessus.current, { rotationY: -118, duration: 0.85 * d(), ease: "bascule" }, 0)
        .to(ombre(), { opacity: 1, duration: 0.85 * d(), ease: "power1.in" }, 0);
    });
  };

  const precedente = () => {
    if (occupe.current || haut <= 0) return;
    occupe.current = true;
    setVue(true);
    mode.current = "retour";
    setHaut(haut - 1);
  };

  const appui = (e: React.PointerEvent) => {
    if ((e.target as HTMLElement).closest("a")) return;
    depart.current = { x: e.clientX, y: e.clientY };
  };
  const relache = (e: React.PointerEvent<HTMLDivElement>) => {
    const a = depart.current;
    depart.current = null;
    if (!a) return;
    const dx = e.clientX - a.x;
    const dy = e.clientY - a.y;
    if (Math.abs(dx) > 36 && Math.abs(dx) > Math.abs(dy)) {
      if (dx < 0) suivante();
      else precedente();
      return;
    }
    if (Math.abs(dx) < 10 && Math.abs(dy) < 10) {
      const r = e.currentTarget.getBoundingClientRect();
      if (e.clientX - r.left > r.width / 2) suivante();
      else precedente();
    }
  };

  return (
    <div className={styles.mobile}>
      <div className={styles.carnet} onPointerDown={appui} onPointerUp={relache} onPointerCancel={() => (depart.current = null)}>
        <div className={styles.pageMobile} aria-hidden="true" inert>
          <Contenu n={bas} />
        </div>
        <div ref={dessus} className={`${styles.pageMobile} ${styles.pageDessus}`} aria-live="polite">
          <Contenu n={haut} />
          <div className={styles.ombreTour} data-ombre-tour />
          {!vue && <span className={styles.coin} aria-hidden="true" />}
        </div>
        {/* La page suivante, chargée d'avance, hors de vue. */}
        {haut + 1 < total && (
          <div className={styles.prechargement} aria-hidden="true" inert>
            <Contenu n={haut + 1} />
          </div>
        )}
      </div>

      <div className={styles.piedMobile}>
        <button type="button" className={styles.fleche} data-sens="avant" onClick={precedente} disabled={haut === 0} aria-label="Page précédente">
          <FlecheLivre sens={-1} />
        </button>
        <span className={styles.compteur}>
          {String(haut + 1).padStart(2, "0")}
          <span className={styles.total}> / {String(total).padStart(2, "0")}</span>
        </span>
        <button type="button" className={styles.fleche} data-sens="apres" onClick={suivante} disabled={haut === total - 1} aria-label="Page suivante">
          <FlecheLivre sens={1} />
        </button>
      </div>
      <p className={styles.invitation} data-vue={vue || undefined} aria-hidden="true">
        <span className={styles.main} />
        Glissez pour tourner les pages
      </p>
    </div>
  );
}

export default function APropos() {
  const racine = useRef<HTMLElement>(null);
  const livre = useRef<HTMLDivElement>(null);
  const feuilles = useRef<(HTMLDivElement | null)[]>([]);
  const entree = useRef<gsap.core.Timeline | null>(null);
  const tournees = useRef(0);
  const enCours = useRef(0);
  const [etale, setEtale] = useState(0); // la double page ouverte : 0 à N
  const [telephone, setTelephone] = useState(false);

  /* Au téléphone, le livre passe à une seule page (voir LivreMobile). */
  useEffect(() => {
    const m = matchMedia("(max-width: 767px)");
    const suivre = () => setTelephone(m.matches);
    suivre();
    m.addEventListener("change", suivre);
    return () => m.removeEventListener("change", suivre);
  }, []);

  /* Les feuilles s'empilent : à droite, la première au-dessus ; à gauche,
     la dernière tournée au-dessus. */
  /* Chaque feuille a aussi sa hauteur dans la pile (z), car Safari ne suit
     pas toujours z-index entre des plans en 3D ; et seules les feuilles
     proches de la double page ouverte sont affichées, pour qu'aucune page
     du dessous ne puisse reparaître au travers. */
  const vol = useRef(new Set<number>());
  const hauteur = (i: number, t: number) => (i < t ? i + 1 : N - i) * 0.4;
  const empiler = useCallback(() => {
    const t = tournees.current;
    feuilles.current.forEach((f, i) => {
      if (!f) return;
      f.style.zIndex = String(i < t ? i + 1 : N - i);
      if (vol.current.has(i)) return;
      const proche = i >= t - 2 && i <= t + 1;
      gsap.set(f, { z: hauteur(i, t), visibility: proche ? "visible" : "hidden" });
    });
  }, []);

  const tourner = useCallback(
    (sens: 1 | -1) => {
      if (innerWidth < 768) return;
      const cible = tournees.current + sens;
      if (cible < 0 || cible > N) return;
      const i = sens === 1 ? tournees.current : tournees.current - 1;
      const f = feuilles.current[i];
      if (!f) return;
      tournees.current = cible;
      setEtale(cible);
      enCours.current += 1;
      vol.current.add(i);
      empiler();
      f.style.zIndex = String(N + 2);
      gsap.set(f, { visibility: "visible" });
      const d = mouvementReduit() ? 0.01 : 1;
      const ombre = f.querySelectorAll("[data-ombre-tour]");
      gsap
        .timeline({
          onComplete: () => {
            enCours.current -= 1;
            vol.current.delete(i);
            empiler();
          },
        })
        .to(f, { rotationY: sens === 1 ? -180 : 0, duration: 1.15 * d, ease: "bascule", overwrite: true }, 0)
        .fromTo(ombre, { opacity: 0 }, { opacity: 1, duration: 0.55 * d, ease: "power1.in", yoyo: true, repeat: 1 }, 0)
        // la page se soulève un peu au milieu du geste
        .to(f, { z: 30, duration: 0.55 * d, ease: "power1.out" }, 0)
        .to(f, { z: hauteur(i, cible), duration: 0.6 * d, ease: "power1.in" }, 0.55 * d);
    },
    [empiler],
  );

  useLayoutEffect(() => {
    empiler();
    const ctx = gsap.context(() => {
      entree.current = gsap
        .timeline({ paused: true })
        .fromTo(
          livre.current,
          { autoAlpha: 0, y: 90, rotationX: 24, scale: 0.94 },
          { autoAlpha: 1, y: 0, rotationX: 0, scale: 1, duration: 1.5, ease: "pose" },
        )
        .from("[data-premiere] [data-ligne]", { autoAlpha: 0, y: 8, duration: 1, ease: "pose", stagger: 0.12 }, 0.7)
        .from("[data-pied]", { autoAlpha: 0, y: 8, duration: 0.8, ease: "pose" }, 1.1);
    }, racine);
    return () => ctx.revert();
  }, [empiler]);

  useEntree(() => {
    if (mouvementReduit()) entree.current?.progress(1);
    else entree.current?.play(0);
  });

  /* Les flèches du clavier. */
  useEffect(() => {
    const touche = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight") tourner(1);
      if (e.key === "ArrowLeft") tourner(-1);
    };
    addEventListener("keydown", touche);
    return () => removeEventListener("keydown", touche);
  }, [tourner]);

  /* Le coin de la page de droite se soulève sous la souris : une invite à
     tourner. */
  useLayoutEffect(() => {
    if (!survolPossible() || mouvementReduit()) return;
    const l = livre.current;
    if (!l) return;
    let soulevee: HTMLDivElement | null = null;
    const bouger = (e: PointerEvent) => {
      if (enCours.current > 0 || innerWidth < 768) return;
      const r = l.getBoundingClientRect();
      const px = (e.clientX - r.left) / r.width;
      const py = (e.clientY - r.top) / r.height;
      const f = feuilles.current[tournees.current] ?? null;
      const pres = f && px > 0.82 && px <= 1 && py > 0 && py < 1;
      if (pres && f) {
        soulevee = f;
        gsap.to(f, { rotationY: -10 * Math.min(1, (px - 0.82) / 0.12), duration: 0.6, ease: "power3.out", overwrite: true });
      } else if (soulevee && soulevee === f) {
        gsap.to(soulevee, { rotationY: 0, duration: 0.6, ease: "power3.out", overwrite: true });
        soulevee = null;
      }
    };
    addEventListener("pointermove", bouger);
    return () => removeEventListener("pointermove", bouger);
  }, []);

  const cliquer = (e: React.MouseEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest("a")) return;
    const r = e.currentTarget.getBoundingClientRect();
    tourner(e.clientX - r.left > r.width / 2 ? 1 : -1);
  };

  const gauche = etale === 0 ? null : 2 * etale; // numéro (1-based) de la page de gauche
  const droite = etale === N ? null : 2 * etale + 1;

  return (
    <main ref={racine} className={styles.apropos}>
      <h1 className="sr-only">A propos, manifeste</h1>
      <Nav fil={[{ titre: "A propos" }]} />

      <div className={styles.table}>
        <div ref={livre} className={styles.livre} onClick={cliquer} data-entree>
          {/* La garde de gauche, et celle de droite sous les feuilles. */}
          <div className={`${styles.garde} ${styles.gardeGauche}`} aria-hidden="true">
            <Logo className={styles.logoGarde} />
          </div>
          <div className={`${styles.garde} ${styles.gardeDroite}`} aria-hidden="true" />

          {FEUILLES.map((f, i) => (
            <div
              key={i}
              ref={(el) => {
                feuilles.current[i] = el;
              }}
              className={styles.feuille}
              data-premiere={i === 0 || undefined}
            >
              <div className={`${styles.face} ${styles.recto}`} inert={!telephone && i !== etale}>
                <Contenu n={f.recto} />
                <div className={styles.ombreTour} data-ombre-tour />
              </div>
              <div className={`${styles.face} ${styles.verso}`} inert={!telephone && i !== etale - 1}>
                <Contenu n={f.verso} />
                <div className={styles.ombreTour} data-ombre-tour />
              </div>
            </div>
          ))}
        </div>

        <div className={styles.pied} data-pied>
          <button type="button" className={styles.fleche} data-sens="avant" onClick={() => tourner(-1)} disabled={etale === 0} aria-label="Page précédente">
            <FlecheLivre sens={-1} />
          </button>
          <span className={styles.compteur} aria-live="polite">
            {[gauche, droite]
              .filter((x): x is number => x !== null)
              .map((x, i) => (
                <Fragment key={x}>
                  {i > 0 && " · "}
                  {String(x).padStart(2, "0")}
                </Fragment>
              ))}
            <span className={styles.total}> / {String(PAGES.length).padStart(2, "0")}</span>
          </span>
          <button type="button" className={styles.fleche} data-sens="apres" onClick={() => tourner(1)} disabled={etale === N} aria-label="Page suivante">
            <FlecheLivre sens={1} />
          </button>
        </div>
      </div>
      {telephone && <LivreMobile />}
      <Credit />
    </main>
  );
}
