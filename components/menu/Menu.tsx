"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import Image, { type StaticImageData } from "next/image";
import { usePathname, useRouter } from "next/navigation";
import { gsap, mouvementReduit, survolPossible } from "@/lib/gsap";
import { PAGES } from "@/lib/pages";
import { useMenu } from "./MenuProvider";
import Fleche from "./Fleche";
import fond from "@/assets/menu/fond.jpg";
import apercuArchives from "@/assets/archives/jonak.jpg";
import apercuAPropos from "@/assets/a-propos/juliette.jpg";
import apercuCarte from "@/assets/carte/carte.jpg";
import apercuContact from "@/assets/contact/fond.jpg";
import styles from "./menu.module.css";

/* La page de choix : une photo floutée et quatre plaques de verre.

   Elle s'ouvre une fois, au bout de l'intro : elle naît du logo, et ses
   quatre plaques sont les quatre mots du logo qui viennent s'y poser (voir
   Accueil.tsx ; l'événement « maison:cartes » dit qu'ils sont arrivés).

   Survoler une plaque, c'est déjà regarder dans la pièce : la photo du fond
   devient celle de la pièce, et un aperçu glisse dans la plaque. Le fond
   respire doucement et suit la souris.

   Elle ne se démonte jamais : posée une fois sous la mise en page, elle
   attend, invisible et inerte. */

const APERCUS: Record<string, StaticImageData> = {
  "/archives": apercuArchives,
  "/a-propos": apercuAPropos,
  "/ou-nous-trouver": apercuCarte,
  "/contact": apercuContact,
};

/** Le rectangle `r` exprimé en `inset()` pour clip-path. */
function decoupe(r: DOMRect | null, arrondi = 4): string {
  if (!r) return `inset(45% 45% 45% 45% round 6px)`;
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
  const [survolee, setSurvolee] = useState<string | null>(null);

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
      const montrerCartes = () =>
        gsap.fromTo(
          items,
          { autoAlpha: 0, y: 0, scale: 1, rotationX: 0 },
          {
            autoAlpha: 1,
            duration: reduit ? 0 : 0.35,
            ease: "power1.out",
            stagger: reduit ? 0 : 0.04,
            onComplete: () => items[0]?.focus({ preventScroll: true }),
          },
        );

      if (reduit) {
        tl.set(el, { autoAlpha: 1, clipPath: PLEIN }).set(pied, { autoAlpha: 1, y: 0 });
        montrerCartes();
        return () => {
          tl.kill();
        };
      }

      tl.set(el, { autoAlpha: 1 })
        .fromTo(el, { clipPath: decoupe(depuis, 4) }, { clipPath: PLEIN, duration: 1.25, ease: "bascule" })
        .fromTo(photo.current, { scale: 1.25 }, { scale: 1, duration: 1.8, ease: "pose" }, 0)
        .fromTo(pied, { autoAlpha: 0, y: 10 }, { autoAlpha: 1, y: 0, duration: 0.8, ease: "pose" }, 0.9);

      if (origine === "intro") {
        // Les plaques sont les mots du logo : elles apparaissent quand ils se
        // posent. Si l'intro est interrompue, elles viennent quand même.
        gsap.set(items, { autoAlpha: 0, y: 0, scale: 1, rotationX: 0 });
        let faites = false;
        const arrivees = () => {
          if (faites) return;
          faites = true;
          montrerCartes();
        };
        addEventListener("maison:cartes", arrivees, { once: true });
        const secours = window.setTimeout(arrivees, 3200);
        return () => {
          tl.kill();
          clearTimeout(secours);
          removeEventListener("maison:cartes", arrivees);
        };
      }

      tl.fromTo(
        items,
        { autoAlpha: 0, y: 70, scale: 1, rotationX: -32, transformOrigin: "50% 100%" },
        { autoAlpha: 1, y: 0, rotationX: 0, duration: 1.15, ease: "pose", stagger: 0.075 },
        0.4,
      ).add(() => items[0]?.focus({ preventScroll: true }), "-=0.6");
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
      // Refermé sans choisir : il se replie là d'où il est venu.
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

  /* Une pièce a été choisie : sa plaque reste et s'efface en dernier, les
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

  /* Le fond suit la souris de quelques pixels. */
  useEffect(() => {
    if (!ouvert || !survolPossible() || mouvementReduit()) return;
    const cible = photo.current?.firstElementChild;
    if (!cible) return;
    const x = gsap.quickTo(cible, "x", { duration: 1.6, ease: "power3.out" });
    const y = gsap.quickTo(cible, "y", { duration: 1.6, ease: "power3.out" });
    const bouger = (e: PointerEvent) => {
      x((e.clientX / innerWidth - 0.5) * -24);
      y((e.clientY / innerHeight - 0.5) * -16);
    };
    addEventListener("pointermove", bouger);
    return () => removeEventListener("pointermove", bouger);
  }, [ouvert]);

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
        // Un clic à côté des plaques referme.
        if (e.target === e.currentTarget || photo.current?.contains(e.target as Node)) fermer();
      }}
    >
      <div ref={photo} className={styles.photo} aria-hidden="true">
        <div className={styles.respire}>
          <Image src={fond} alt="" fill sizes="100vw" placeholder="blur" className={styles.image} />
          {PAGES.map((p) => (
            <Image
              key={p.href}
              src={APERCUS[p.href]}
              alt=""
              fill
              sizes="100vw"
              className={`${styles.image} ${styles.fondPiece}`}
              data-visible={ouvert && survolee === p.href ? "" : undefined}
            />
          ))}
        </div>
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
            data-carte-menu={i}
            aria-current={chemin === p.href || chemin.startsWith(`${p.href}/`) ? "page" : undefined}
            onPointerEnter={() => setSurvolee(p.href)}
            onPointerLeave={() => setSurvolee((s) => (s === p.href ? null : s))}
            onFocus={(e) => e.currentTarget.matches(":focus-visible") && setSurvolee(p.href)}
            onBlur={() => setSurvolee((s) => (s === p.href ? null : s))}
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
            <span className={styles.apercu} aria-hidden="true">
              <Image src={APERCUS[p.href]} alt="" fill sizes="120px" className={styles.image} />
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
