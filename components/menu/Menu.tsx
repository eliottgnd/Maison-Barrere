"use client";

import { useEffect, useLayoutEffect, useRef } from "react";
import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
import { gsap, mouvementReduit } from "@/lib/gsap";
import { PAGES } from "@/lib/pages";
import { useMenu } from "./MenuProvider";
import Fleche from "./Fleche";
import fond from "@/assets/menu/fond.jpg";
import styles from "./menu.module.css";

/* Le menu : une photo floutée et quatre plaques de verre.

   Il naît de ce qui l'a ouvert. Depuis une page, il se déploie à partir
   de la puce « Menu » — le rectangle de la puce s'agrandit jusqu'aux bords
   de l'écran — et s'y replie si on le referme. Au bout de l'intro, il
   s'ouvre depuis le tirage central, comme si l'on entrait dans la photo.

   Il ne se démonte jamais : posé une fois sous la mise en page, il attend,
   invisible et inerte. */

/** Le rectangle `r` exprimé en `inset()` pour clip-path. */
function decoupe(r: DOMRect | null, arrondi = 4): string {
  if (!r) return `inset(4% 37% 4% 37% round 6px)`;
  const b = innerHeight - r.bottom;
  const d = innerWidth - r.right;
  return `inset(${r.top}px ${d}px ${b}px ${r.left}px round ${arrondi}px)`;
}

const PLEIN = "inset(0px 0px 0px 0px round 0px)";

export default function Menu() {
  const { ouvert, origine, destination, depuis, fermer, naviguer } = useMenu();
  const router = useRouter();
  const chemin = usePathname();
  const racine = useRef<HTMLDivElement>(null);
  const photo = useRef<HTMLDivElement>(null);
  const cartes = useRef<HTMLAnchorElement[]>([]);
  const dejaOuvert = useRef(false);
  const retourFocus = useRef<HTMLElement | null>(null);
  const depuisRef = useRef<DOMRect | null>(null);
  const destinationRef = useRef<string | null>(null);

  useLayoutEffect(() => {
    gsap.set(racine.current, { autoAlpha: 0 });
  }, []);

  /* Ouverture et fermeture. */
  useEffect(() => {
    const el = racine.current;
    if (!el) return;
    const items = cartes.current.filter(Boolean);
    const pied = el.querySelectorAll("[data-pied]");
    const reduit = mouvementReduit();

    if (ouvert) {
      dejaOuvert.current = true;
      depuisRef.current = depuis;
      retourFocus.current = document.activeElement as HTMLElement | null;
      document.documentElement.style.overflow = "hidden";
      for (const p of PAGES) router.prefetch(p.href);

      const tl = gsap.timeline();
      if (reduit) {
        tl.set(el, { autoAlpha: 1, clipPath: PLEIN }).set([...items, ...pied], { autoAlpha: 1, y: 0, scale: 1, rotationX: 0 });
      } else {
        const depart = decoupe(depuis, origine === "intro" ? 0 : 4);
        tl.set(el, { autoAlpha: 1 })
          .fromTo(el, { clipPath: depart }, { clipPath: PLEIN, duration: origine === "intro" ? 1.25 : 1, ease: "bascule" })
          .fromTo(photo.current, { scale: 1.22 }, { scale: 1, duration: 1.7, ease: "pose" }, 0)
          .fromTo(
            items,
            { autoAlpha: 0, y: 70, scale: 1, rotationX: -32, transformOrigin: "50% 100%" },
            { autoAlpha: 1, y: 0, rotationX: 0, duration: 1.15, ease: "pose", stagger: 0.075 },
            0.4,
          )
          .fromTo(pied, { autoAlpha: 0, y: 10 }, { autoAlpha: 1, y: 0, duration: 0.8, ease: "pose" }, 0.85);
      }
      tl.add(() => items[0]?.focus({ preventScroll: true }), "-=0.6");
      return () => {
        tl.kill();
      };
    }

    if (!dejaOuvert.current) return;
    document.documentElement.style.removeProperty("overflow");
    const tl = gsap.timeline({ onComplete: () => gsap.set(el, { clipPath: PLEIN }) });
    if (reduit) {
      tl.set(el, { autoAlpha: 0 });
    } else if (depuisRef.current && !destinationRef.current) {
      // Refermé sans choisir : il se replie dans la puce.
      tl.to([...items, ...pied], { autoAlpha: 0, y: -16, duration: 0.3, ease: "power2.in", stagger: { each: 0.03, from: "end" } })
        .to(el, { clipPath: decoupe(depuisRef.current), duration: 0.75, ease: "bascule" }, 0.12)
        .to(photo.current, { scale: 1.15, duration: 0.75, ease: "bascule" }, 0.12)
        .set(el, { autoAlpha: 0 });
    } else {
      tl.to([...items, ...pied], { autoAlpha: 0, y: -24, duration: 0.35, ease: "power2.in", stagger: { each: 0.04, from: "end" } })
        .to(el, { autoAlpha: 0, duration: 0.6, ease: "power2.inOut" }, 0.1)
        .to(photo.current, { scale: 1.06, duration: 0.7, ease: "power2.in" }, 0);
    }
    destinationRef.current = null;
    const f = retourFocus.current;
    if (f && document.contains(f)) f.focus({ preventScroll: true });
    return () => {
      tl.kill();
    };
  }, [ouvert, origine, depuis, router]);

  /* Une pièce a été choisie : sa carte reste et s'efface en dernier, les
     autres partent d'abord. Puis la navigation part ; le retrait du fond se
     joue quand la nouvelle page est montée. */
  useEffect(() => {
    if (!destination) return;
    destinationRef.current = destination;
    const items = cartes.current.filter(Boolean);
    const choisie = items.find((c) => c.getAttribute("href") === destination);
    const autres = items.filter((c) => c !== choisie);
    const partir = () => dispatchEvent(new CustomEvent("maison:partir", { detail: destination }));

    if (mouvementReduit()) {
      partir();
      return;
    }
    const tl = gsap
      .timeline({ onComplete: partir })
      .to(autres, { autoAlpha: 0, y: 18, scale: 0.97, duration: 0.4, ease: "power2.in", stagger: 0.04 })
      .to(choisie ?? [], { scale: 1.04, duration: 0.5, ease: "pose" }, 0)
      .to(choisie ?? [], { autoAlpha: 0, y: -16, duration: 0.35, ease: "power2.in" }, 0.35);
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

  return (
    <div
      ref={racine}
      className={styles.menu}
      role="dialog"
      aria-modal="true"
      aria-label="Menu"
      aria-hidden={!ouvert}
      inert={!ouvert}
      onClick={(e) => {
        // Un clic à côté des cartes referme.
        if (e.target === e.currentTarget || e.target === photo.current) fermer();
      }}
    >
      <div ref={photo} className={styles.photo} aria-hidden="true">
        <Image src={fond} alt="" fill sizes="100vw" placeholder="blur" className={styles.image} />
      </div>

      <nav className={styles.cartes} aria-label="Pièces de la maison">
        {PAGES.map((p, i) => (
          <a
            key={p.href}
            ref={(el) => {
              if (el) cartes.current[i] = el;
            }}
            href={p.href}
            className={`${styles.carte} verre`}
            aria-current={chemin === p.href || chemin.startsWith(`${p.href}/`) ? "page" : undefined}
            onClick={(e) => {
              e.preventDefault();
              naviguer(p.href);
            }}
          >
            <span className={styles.haut}>
              <span className={styles.titre}>{p.titre}</span>
              <span className={styles.fleche} aria-hidden="true">
                <Fleche />
              </span>
            </span>
            <span className={styles.bas}>
              <span className={styles.info}>{p.info}</span>
              <span className={styles.numero} aria-hidden="true">
                {String(i + 1).padStart(2, "0")}
              </span>
            </span>
          </a>
        ))}
      </nav>

      <div className={styles.pied} data-pied>
        <span>Maison Barrere</span>
        <a href="https://instagram.com/maison_barrere" target="_blank" rel="noreferrer" className={styles.insta}>
          Instagram ↗
        </a>
      </div>
    </div>
  );
}
