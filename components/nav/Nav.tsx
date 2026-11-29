"use client";

import { useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { gsap, mouvementReduit, survolPossible } from "@/lib/gsap";
import { PAGES } from "@/lib/pages";
import { useEntree } from "@/components/menu/MenuProvider";
import Fleche from "@/components/menu/Fleche";
import Chevron from "./Chevron";
import styles from "./nav.module.css";

/* La barre des pages.

   La maquette donne deux puces : « Menu » et la pièce où l'on est. On ne
   garde que « Menu » : la pièce se voit d'elle-même.

   Le grand menu (les quatre plaques sur la photo) ne s'ouvre qu'une fois,
   au bout de l'intro. Ensuite, c'est la puce « Menu » elle-même qui
   s'étire : elle descend en un panneau de verre qui liste les pièces,
   « Menu » devient « Fermer », et sa flèche se retourne. Elle se
   replie de la même façon.

   - Le fil : depuis un projet, une puce ramène aux archives.
   - À droite, Instagram, où se passent les commandes.

   Chaque puce est un peu aimantée par la souris. */

export type Etape = { titre: string; href?: string };

const FERME = { largeur: 138, hauteur: 80 };

export default function Nav({
  fil = [],
  theme = "clair",
  instagram = true,
}: {
  fil?: Etape[];
  theme?: "clair" | "sombre";
  instagram?: boolean;
}) {
  const router = useRouter();
  const chemin = usePathname();
  const racine = useRef<HTMLElement>(null);
  const panneau = useRef<HTMLDivElement>(null);
  const tl = useRef<gsap.core.Timeline | null>(null);
  const [ouvert, setOuvert] = useState(false);
  const deja = useRef(false);
  const id = useId();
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
        );
      gsap.set("[data-ligne-menu]", { autoAlpha: 0 });
      gsap.set("[data-libelle='fermer']", { yPercent: 100 });
    }, racine);
    return () => ctx.revert();
  }, []);

  useEntree(() => {
    if (mouvementReduit()) tl.current?.progress(1);
    else tl.current?.play(0.1);
  });

  /* Le panneau s'étire ou se replie. */
  useEffect(() => {
    const p = panneau.current;
    if (!p) return;
    if (!ouvert && !deja.current) return;
    deja.current = true;
    const lignes = p.querySelectorAll("[data-ligne-menu]");
    const d = mouvementReduit() ? 0 : 1;
    const t = gsap.timeline({ defaults: { ease: "bascule" } });
    if (ouvert) {
      const largeur = Math.min(320, innerWidth - 32);
      t.to(p, { x: 0, y: 0, width: largeur, height: "auto", borderRadius: 16, duration: 0.75 * d }, 0)
        .to(p.querySelector("[data-libelle='menu']"), { yPercent: -100, duration: 0.5 * d }, 0)
        .to(p.querySelector("[data-libelle='fermer']"), { yPercent: 0, duration: 0.5 * d }, 0.05)
        .fromTo(
          lignes,
          { autoAlpha: 0, y: 14 },
          { autoAlpha: 1, y: 0, duration: 0.7 * d, ease: "pose", stagger: 0.05 * d },
          0.25 * d,
        );
    } else {
      t.to(lignes, { autoAlpha: 0, y: -8, duration: 0.25 * d, ease: "power2.in", stagger: { each: 0.03 * d, from: "end" } }, 0)
        .to(p, { width: FERME.largeur, height: FERME.hauteur, borderRadius: 12, duration: 0.65 * d }, 0.15 * d)
        .to(p.querySelector("[data-libelle='menu']"), { yPercent: 0, duration: 0.5 * d }, 0.2 * d)
        .to(p.querySelector("[data-libelle='fermer']"), { yPercent: 100, duration: 0.5 * d }, 0.2 * d);
    }
    return () => {
      t.kill();
    };
  }, [ouvert]);

  /* Échap, ou un clic ailleurs, referme. */
  useEffect(() => {
    if (!ouvert) return;
    const touche = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOuvert(false);
    };
    const clic = (e: PointerEvent) => {
      if (!panneau.current?.contains(e.target as Node)) setOuvert(false);
    };
    addEventListener("keydown", touche);
    addEventListener("pointerdown", clic);
    return () => {
      removeEventListener("keydown", touche);
      removeEventListener("pointerdown", clic);
    };
  }, [ouvert]);

  /* L'aimant : la puce glisse de quelques pixels vers le pointeur. */
  useLayoutEffect(() => {
    if (!survolPossible() || mouvementReduit()) return;
    const puces = Array.from(racine.current?.querySelectorAll<HTMLElement>("[data-aimant]") ?? []);
    const nettoyages = puces.map((p) => {
      const x = gsap.quickTo(p, "x", { duration: 0.6, ease: "power3.out" });
      const y = gsap.quickTo(p, "y", { duration: 0.6, ease: "power3.out" });
      const bouger = (e: PointerEvent) => {
        if (p.dataset.ouvert !== undefined) return;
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

  const aller = (href: string) => {
    setOuvert(false);
    if (href === chemin) return;
    router.prefetch(href);
    // Le panneau se replie pendant que la page change.
    router.push(href);
  };

  const courante = fil.length - 1;
  const teinte = sombre ? undefined : "fume";

  return (
    <nav ref={racine} className={styles.nav} data-theme={theme} aria-label="Navigation">
      <div className={styles.groupe}>
        <div className={styles.emplacement} data-entree>
          <div
            ref={panneau}
            className={`${styles.panneau} verre`}
            data-teinte={teinte}
            data-ouvert={ouvert || undefined}
          >
            <button
              type="button"
              className={styles.entete}
              aria-expanded={ouvert}
              aria-controls={`${id}-pieces`}
              onClick={() => setOuvert((o) => !o)}
            >
              <span className={styles.libelle}>
                <span data-libelle="menu">Menu</span>
                <span data-libelle="fermer" aria-hidden={!ouvert}>
                  Fermer
                </span>
              </span>
              <Chevron className={styles.chevron} />
            </button>

            <ul id={`${id}-pieces`} className={styles.pieces} inert={!ouvert}>
              {PAGES.map((p) => {
                const ici = chemin === p.href || chemin.startsWith(`${p.href}/`);
                return (
                  <li key={p.href} data-ligne-menu>
                    <a
                      href={p.href}
                      className={styles.piece}
                      aria-current={ici ? "page" : undefined}
                      onClick={(e) => {
                        e.preventDefault();
                        aller(p.href);
                      }}
                    >
                      <span>{p.titre}</span>
                      <span className={styles.flechePiece} aria-hidden="true">
                        <Fleche />
                      </span>
                    </a>
                  </li>
                );
              })}
              <li className={styles.piedMenu} data-ligne-menu>
                <a href="https://instagram.com/maison_barrere" target="_blank" rel="noreferrer">
                  Instagram ↗
                </a>
                <a href="https://ashenstar.fr" target="_blank" rel="noreferrer">
                  Designé par ashenstar.fr
                </a>
              </li>
            </ul>
          </div>
        </div>

        {/* Le fil : seulement les pièces d'où l'on vient (Archives, depuis un
            projet). La pièce courante n'a plus de puce. */}
        {fil
          .filter((e, i) => i !== courante && e.href)
          .map((e) => (
            <Link
              key={e.titre}
              href={e.href!}
              className={`${styles.puce} ${styles.lien} verre`}
              data-teinte={teinte}
              data-entree
              data-aimant
            >
              <span className={styles.haut}>
                <span>{e.titre}</span>
                <span className={styles.retour} aria-hidden="true">
                  ←
                </span>
              </span>
            </Link>
          ))}
      </div>

      {instagram && (
        <a
          href="https://instagram.com/maison_barrere"
          target="_blank"
          rel="noreferrer"
          className={`${styles.puce} ${styles.instagram} verre`}
          data-teinte={teinte}
          data-entree
          data-aimant
        >
          <span className={styles.haut}>
            <span>Instagram</span>
            <span className={styles.fleche} aria-hidden="true">
              <Fleche />
            </span>
          </span>
        </a>
      )}
    </nav>
  );
}
