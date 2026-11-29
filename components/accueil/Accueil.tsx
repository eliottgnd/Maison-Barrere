"use client";

import { useEffect, useLayoutEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import { gsap, SplitText, mouvementReduit, survolPossible } from "@/lib/gsap";
import { useEntree, useMenu } from "@/components/menu/MenuProvider";
import { BARRERE, FURNITURE, LOGO_HAUTEUR, LOGO_LARGEUR, MAISON, TABLEWARE } from "@/lib/logo";
import styles from "./accueil.module.css";

/* L'accueil : un nom au milieu d'une page crème.

   L'arrivée : le nom bascule lettre à lettre et sort du flou.

   Survolé, le nom pâlit et laisse « Entrer » (les deux états de la
   maquette).

   Cliqué, le logo devient la page de choix, à la manière du signe
   d'Ashenstar qui se change en « Infos » :
   1. le logo de la maison se trace au pinceau à la place du nom, puis
      l'encre le remplit ;
   2. ses quatre mots (MAISON, BARRERE, TABLEWARE &, FURNITURE) se
      condensent chacun en un bloc d'encre ;
   3. la page de choix s'ouvre depuis le logo, et les quatre blocs vont se
      poser là où sont ses quatre plaques, en devenant du verre ; les
      plaques prennent le relais.

   Un clic pendant l'intro la presse. Refermer le menu sans choisir de
   pièce ramène ici, au nom seul. */

/* Les quatre mots du logo, dans l'ordre des plaques du menu. */
const MOTS = [MAISON, BARRERE, TABLEWARE, FURNITURE];

/** Déplace et met à l'échelle un tracé du logo (commandes M, C, Z absolues). */
function placer(trace: string, k: number, tx: number, ty: number): string {
  let i = 0;
  return trace.replace(/-?\d+(?:\.\d+)?/g, (n) => {
    const v = Number(n);
    const r = i++ % 2 === 0 ? v * k + tx : v * k + ty;
    return r.toFixed(2);
  });
}

export default function Accueil() {
  const { ouvrir, ouvert, origine } = useMenu();
  const chemin = usePathname();
  const racine = useRef<HTMLElement>(null);
  const seuil = useRef<HTMLButtonElement>(null);
  const titre = useRef<HTMLSpanElement>(null);
  const entrer = useRef<HTMLSpanElement>(null);
  const toile = useRef<SVGSVGElement>(null);
  const tl = useRef<{
    arrivee?: gsap.core.Timeline;
    survol?: gsap.core.Timeline;
    intro?: gsap.core.Timeline;
    lettres?: HTMLElement[];
    sorties?: Element[];
  }>({});
  const etat = useRef<"repos" | "intro">("repos");

  /* `ouvrir` passé par une ref : la timeline n'en dépend pas. */
  const ouvrirRef = useRef(ouvrir);
  useEffect(() => {
    ouvrirRef.current = ouvrir;
  });

  useLayoutEffect(() => {
    const ctx = gsap.context(() => {
      const t = SplitText.create(titre.current, { type: "chars" });
      const e = SplitText.create(entrer.current, { type: "chars", mask: "chars" });
      const lettres = t.chars as HTMLElement[];
      tl.current.lettres = lettres;
      tl.current.sorties = e.chars;

      gsap.set(e.chars, { yPercent: 100, autoAlpha: 0 });

      /* L'arrivée : le nom bascule lettre à lettre et sort du flou. */
      tl.current.arrivee = gsap
        .timeline({ paused: true })
        .set(titre.current, { autoAlpha: 1 })
        .fromTo(
          lettres,
          { autoAlpha: 0, yPercent: 70, rotationX: -85, filter: "blur(8px)" },
          {
            autoAlpha: 1,
            yPercent: 0,
            rotationX: 0,
            filter: "blur(0px)",
            duration: 1.25,
            ease: "pose",
            stagger: { each: 0.045, from: "center" },
          },
          0.2,
        )
        .fromTo("[data-coin]", { autoAlpha: 0, y: 8 }, { autoAlpha: 1, y: 0, duration: 1, ease: "pose", stagger: 0.1 }, 1.1);

      /* Le survol, en deux temps comme la maquette : le nom pâlit à 10 %
         pendant que « Entrer » monte, puis disparaît tout à fait. */
      tl.current.survol = gsap
        .timeline({ paused: true })
        .to(lettres, {
          opacity: 0.1,
          filter: "blur(1.5px)",
          duration: 0.45,
          ease: "power2.out",
          stagger: { each: 0.02, from: "center" },
        })
        .to(e.chars, { yPercent: 0, autoAlpha: 1, duration: 0.7, ease: "pose", stagger: 0.035 }, 0.08)
        .to(lettres, { opacity: 0, duration: 0.5, ease: "power1.inOut" }, 0.75);
    }, racine);
    return () => ctx.revert();
  }, []);

  /* L'intro est construite au clic : le logo se trace là où le nom est
     affiché, et les plaques du menu ont la place que l'écran leur donne. */
  const construireIntro = () => {
    const svg = toile.current;
    const nom = titre.current;
    if (!svg || !nom) return null;
    const plaques = Array.from(document.querySelectorAll<HTMLElement>("[data-carte-menu]"));
    if (plaques.length < MOTS.length) return null;

    svg.setAttribute("viewBox", `0 0 ${innerWidth} ${innerHeight}`);

    // Le logo, centré sur le nom, un peu plus large que lui.
    const r = nom.getBoundingClientRect();
    const largeur = Math.min(Math.max(r.width * 1.7, 320), innerWidth - 48);
    const k = largeur / LOGO_LARGEUR;
    const tx = r.left + r.width / 2 - largeur / 2;
    const ty = r.top + r.height / 2 - (LOGO_HAUTEUR * k) / 2;

    const traits = Array.from(svg.querySelectorAll<SVGPathElement>("[data-mot]"));
    const blocs = Array.from(svg.querySelectorAll<SVGRectElement>("[data-bloc]"));
    traits.forEach((p, n) => p.setAttribute("d", placer(MOTS[n], k, tx, ty)));

    // Chaque bloc part de la boîte de son mot, et arrive sur sa plaque.
    const departs = traits.map((p) => {
      const b = p.getBBox();
      const marge = Math.max(2, b.height * 0.12);
      return { x: b.x - marge, y: b.y - marge, width: b.width + marge * 2, height: b.height + marge * 2 };
    });
    const arrivees = plaques.map((p) => {
      const b = p.getBoundingClientRect();
      return { x: b.left, y: b.top, width: b.width, height: b.height };
    });
    const centreLogo = new DOMRect(tx, ty, largeur, LOGO_HAUTEUR * k);

    const lettres = tl.current.lettres ?? [];
    const sorties = tl.current.sorties ?? [];
    const i = gsap.timeline({ paused: true });

    i.set(seuil.current, { pointerEvents: "none" })
      .set(svg, { autoAlpha: 1 }, 0)
      .to(sorties, { yPercent: -100, autoAlpha: 0, duration: 0.4, ease: "power3.in", stagger: 0.025 }, 0)
      .to("[data-coin]", { autoAlpha: 0, duration: 0.4 }, 0)
      .to(
        lettres,
        { autoAlpha: 0, filter: "blur(6px)", duration: 0.45, ease: "power2.in", stagger: { each: 0.02, from: "center" } },
        0,
      )

      /* 1. Le logo se trace, puis l'encre le remplit. */
      .fromTo(
        traits,
        { drawSVG: "0%", fillOpacity: 0, strokeOpacity: 1, autoAlpha: 1 },
        { drawSVG: "100%", duration: 1, ease: "power1.inOut", stagger: 0.12 },
        0.2,
      )
      .to(traits, { fillOpacity: 1, duration: 0.3, ease: "power2.in" }, 1.15)
      .to(traits, { strokeOpacity: 0, duration: 0.3 }, 1.35);

    /* 2. Chaque mot se condense en un bloc d'encre, de gauche à droite. */
    blocs.forEach((b, n) => {
      const d = departs[n];
      i.fromTo(
        b,
        {
          attr: { x: d.x, y: d.y, width: 0, height: d.height, rx: 2 },
          fill: "#0b0b0b",
          fillOpacity: 1,
          strokeOpacity: 0,
          autoAlpha: 1,
        },
        { attr: { width: d.width }, duration: 0.42, ease: "power3.inOut" },
        1.55 + n * 0.08,
      ).set(traits[n], { autoAlpha: 0 }, 1.97 + n * 0.08);
    });

    /* 3. La page de choix s'ouvre depuis le logo ; les blocs volent vers
       les plaques et deviennent du verre. */
    i.call(() => ouvrirRef.current("intro", centreLogo), [], 2.15);
    blocs.forEach((b, n) => {
      const a = arrivees[n];
      i.to(
        b,
        { attr: { x: a.x, y: a.y, width: a.width, height: a.height, rx: 6 }, duration: 1.1, ease: "bascule" },
        2.3 + n * 0.07,
      ).to(b, { fill: "#ffffff", fillOpacity: 0.35, strokeOpacity: 0.7, duration: 0.7, ease: "power1.inOut" }, 2.6 + n * 0.07);
    });
    i.call(() => dispatchEvent(new Event("maison:cartes")), [], 3.55)
      .to(blocs, { autoAlpha: 0, duration: 0.35, ease: "power1.out" }, 3.6)
      .set(svg, { autoAlpha: 0 });
    return i;
  };

  useEntree(() => {
    if (mouvementReduit()) tl.current.arrivee?.progress(1);
    else tl.current.arrivee?.play(0);
  });

  /* L'aimant : le nom penche un peu vers la souris. */
  useLayoutEffect(() => {
    if (!survolPossible() || mouvementReduit()) return;
    const el = titre.current;
    if (!el) return;
    const x = gsap.quickTo(el, "x", { duration: 1, ease: "power3.out" });
    const y = gsap.quickTo(el, "y", { duration: 1, ease: "power3.out" });
    const bouger = (e: PointerEvent) => {
      if (etat.current !== "repos") return;
      x((e.clientX / innerWidth - 0.5) * 14);
      y((e.clientY / innerHeight - 0.5) * 10);
    };
    addEventListener("pointermove", bouger);
    return () => removeEventListener("pointermove", bouger);
  }, []);

  /* Le menu se referme sur l'accueil sans qu'on ait choisi de pièce : on
     revient au nom. */
  useEffect(() => {
    if (ouvert || etat.current !== "intro" || chemin !== "/" || origine !== "intro") return;
    const id = setTimeout(() => {
      etat.current = "repos";
      const i = tl.current.intro;
      i?.pause(0);
      i?.kill();
      tl.current.intro = undefined;
      gsap.set(toile.current, { autoAlpha: 0 });
      tl.current.survol?.pause(0);
      tl.current.arrivee?.play(0);
    }, 450);
    return () => clearTimeout(id);
  }, [ouvert, chemin, origine]);

  const survoler = (oui: boolean) => {
    if (etat.current !== "repos") return;
    const s = tl.current.survol;
    if (!s) return;
    if (oui) s.timeScale(1).play();
    else s.timeScale(1.5).reverse();
  };

  const entrerDansLaMaison = () => {
    if (etat.current !== "repos") return;
    etat.current = "intro";
    if (mouvementReduit()) {
      ouvrir("intro");
      return;
    }
    gsap.to(titre.current, { x: 0, y: 0, duration: 0.3 });
    tl.current.arrivee?.progress(1);
    const i = construireIntro();
    if (!i) {
      ouvrir("intro");
      return;
    }
    tl.current.intro = i;
    i.play(0);
    // Un clic pendant l'intro la presse.
    const presser = () => {
      if (i.isActive()) i.timeScale(3);
    };
    setTimeout(() => addEventListener("pointerdown", presser, { once: true }), 300);
    i.eventCallback("onComplete", () => removeEventListener("pointerdown", presser));
  };

  return (
    <main ref={racine} className={styles.accueil}>
      <h1 className="sr-only">Maison Barrere</h1>

      <button
        ref={seuil}
        type="button"
        className={styles.seuil}
        aria-label="Entrer dans la maison"
        onPointerEnter={(e) => e.pointerType === "mouse" && survoler(true)}
        onPointerLeave={(e) => e.pointerType === "mouse" && survoler(false)}
        onFocus={() => survoler(true)}
        onBlur={() => survoler(false)}
        onClick={entrerDansLaMaison}
      >
        <span ref={titre} className={styles.titre} aria-hidden="true" data-entree>
          Maison Barrere
        </span>
        <span ref={entrer} className={styles.entrer} aria-hidden="true">
          Entrer
        </span>
      </button>

      <p className={`${styles.coin} ${styles.coinGauche}`} data-coin data-entree>
        Tableware &amp; Furniture
      </p>
      <p className={`${styles.coin} ${styles.coinDroit}`} data-coin data-entree>
        Marseille · Barcelone
      </p>

      {/* La toile de l'intro, à l'échelle de l'écran et au-dessus de tout,
          menu compris : le logo, puis ses quatre blocs. */}
      <svg ref={toile} className={styles.toile} aria-hidden="true">
        {MOTS.map((_, n) => (
          <path key={n} data-mot={n} className={styles.mot} d="" />
        ))}
        {MOTS.map((_, n) => (
          <rect key={n} data-bloc={n} className={styles.bloc} x="0" y="0" width="0" height="0" rx="0" />
        ))}
      </svg>
    </main>
  );
}
