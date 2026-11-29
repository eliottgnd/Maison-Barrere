"use client";

import { useEffect, useLayoutEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import { gsap, SplitText, mouvementReduit, survolPossible } from "@/lib/gsap";
import { useEntree, useMenu } from "@/components/menu/MenuProvider";
import { BARRERE, LOGO_LARGEUR, MAISON, MOT_HAUTEUR } from "@/lib/logo";
import fond from "@/assets/menu/fond.jpg";
import styles from "./accueil.module.css";

/* L'accueil : un nom au milieu d'une page crème.

   L'arrivée : le nom bascule lettre à lettre et sort du flou.

   Le survol : le nom se floute et s'efface d'un coup, « Entrer » sort du
   flou à sa place (les deux états de la maquette, sans l'étape à 10 %).
   La souris partie, le nom revient.

   Le clic : on entre dans la maison par son nom. Le logo se pose au
   centre, la photo de la page de choix apparaît dans ses lettres, puis on
   plonge à travers le « I » de MAISON jusqu'à ce que la photo remplisse
   l'écran. La page de choix prend le relais, ses plaques montent.

   Un clic pendant l'intro la presse. Refermer le menu sans choisir de
   pièce ramène ici, au nom seul. */

const NOM = "Maison Barrere";
const STYLE_NOM = { fontSize: 36, letterSpacing: "-1.44px", color: "#0b0b0b" };

/* Le centre du « I » de MAISON, dans le repère du logo : le trait plein
   par lequel on plonge. */
const PORTE = { x: 236.5, y: 72 };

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
  const intro = useRef<gsap.core.Timeline | null>(null);
  const etat = useRef<"arrivee" | "repos" | "intro">("arrivee");

  /* `ouvrir` passé par une ref : la timeline n'en dépend pas. */
  const ouvrirRef = useRef(ouvrir);
  useEffect(() => {
    ouvrirRef.current = ouvrir;
  });

  /* Le survol : le nom se floute et laisse « Entrer », et inversement.
     Rapide : la main n'attend pas. */
  const survoler = (oui: boolean) => {
    if (etat.current !== "repos") return;
    const d = mouvementReduit() ? 0 : 1;
    const sortant = oui ? titre.current : entrer.current;
    const entrant = oui ? entrer.current : titre.current;
    gsap.to(sortant, {
      autoAlpha: 0,
      filter: "blur(10px)",
      scale: 0.97,
      duration: 0.22 * d,
      ease: "power2.in",
      overwrite: true,
    });
    gsap.fromTo(
      entrant,
      { autoAlpha: 0, filter: "blur(8px)", scale: 1.03 },
      { autoAlpha: 1, filter: "blur(0px)", scale: 1, duration: 0.32 * d, delay: 0.08 * d, ease: "power3.out", overwrite: true },
    );
  };

  /* L'arrivée : découpée en lettres le temps de l'animation, puis rendue
     au texte, que le survol brouille. */
  const arriver = () => {
    const el = titre.current;
    if (!el) return;
    gsap.killTweensOf(el);
    el.textContent = NOM;
    gsap.set(el, { ...STYLE_NOM, autoAlpha: 1, scale: 1, filter: "none" });
    gsap.set(entrer.current, { autoAlpha: 0 });
    etat.current = "arrivee";
    if (mouvementReduit()) {
      etat.current = "repos";
      return;
    }
    const t = SplitText.create(el, { type: "chars" });
    gsap
      .timeline({
        onComplete: () => {
          t.revert();
          etat.current = "repos";
          // La souris attendait déjà sur le nom : il se change tout de suite.
          if (seuil.current?.matches(":hover")) survoler(true);
        },
      })
      .fromTo(
        t.chars,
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
  };

  useEntree(arriver);
  const arriverRef = useRef(arriver);
  useEffect(() => {
    arriverRef.current = arriver;
  });

  /* L'aimant : le nom penche un peu vers la souris. */
  useLayoutEffect(() => {
    if (!survolPossible() || mouvementReduit()) return;
    const el = seuil.current;
    if (!el) return;
    const x = gsap.quickTo(el, "x", { duration: 1, ease: "power3.out" });
    const y = gsap.quickTo(el, "y", { duration: 1, ease: "power3.out" });
    const bouger = (e: PointerEvent) => {
      if (etat.current === "intro") return;
      x((e.clientX / innerWidth - 0.5) * 14);
      y((e.clientY / innerHeight - 0.5) * 10);
    };
    addEventListener("pointermove", bouger);
    return () => removeEventListener("pointermove", bouger);
  }, []);

  /* L'intro, construite au clic : le logo se place à l'écran tel qu'il est. */
  const construireIntro = () => {
    const svg = toile.current;
    const nom = titre.current;
    if (!svg) return null;
    const W = innerWidth;
    const H = innerHeight;
    svg.setAttribute("viewBox", `0 0 ${W} ${H}`);

    const largeur = Math.min(W * 0.62, 760);
    const k = largeur / LOGO_LARGEUR;
    const tx = W / 2 - largeur / 2;
    const ty = H / 2 - (MOT_HAUTEUR * k) / 2;
    const d = placer(`${MAISON} ${BARRERE}`, k, tx, ty);
    const encre = svg.querySelector<SVGPathElement>("[data-encre]")!;
    const fenetre = svg.querySelector<SVGPathElement>("[data-fenetre]")!;
    const photo = svg.querySelector<SVGImageElement>("[data-photo]")!;
    encre.setAttribute("d", d);
    fenetre.setAttribute("d", d);
    // La photo cadrée comme le fond de la page de choix (débord de 28 px).
    photo.setAttribute("x", "-28");
    photo.setAttribute("y", "-28");
    photo.setAttribute("width", String(W + 56));
    photo.setAttribute("height", String(H + 56));

    const porte = `${PORTE.x * k + tx} ${PORTE.y * k + ty}`;
    const centre = `${W / 2} ${H / 2}`;
    // Assez grand pour que le « I » couvre tout l'écran.
    const plongee = (Math.max(W, H) * 2.4) / (35 * k);

    const i = gsap.timeline({ paused: true });
    i.set(seuil.current, { pointerEvents: "none" })
      .to([nom, entrer.current], { autoAlpha: 0, scale: 0.94, filter: "blur(6px)", duration: 0.4, ease: "power2.in" }, 0)
      .to("[data-coin]", { autoAlpha: 0, duration: 0.4 }, 0)
      .set(svg, { autoAlpha: 1, filter: "blur(0px)" }, 0.15)

      /* Le logo se pose, à l'encre. */
      .fromTo(encre, { opacity: 0, scale: 0.92, svgOrigin: centre }, { opacity: 1, scale: 1, duration: 0.8, ease: "pose" }, 0.2)
      .fromTo(fenetre, { scale: 0.92, svgOrigin: centre }, { scale: 1, duration: 0.8, ease: "pose" }, 0.2)

      /* La photo apparaît dans ses lettres. */
      .fromTo(photo, { opacity: 0, scale: 1.18, svgOrigin: centre }, { opacity: 1, scale: 1, duration: 2.2, ease: "pose" }, 0.85)
      .to(encre, { opacity: 0, duration: 0.7, ease: "power1.inOut" }, 0.95)

      /* On plonge à travers le « I ». */
      .fromTo(
        fenetre,
        { scale: 1 },
        { scale: plongee, svgOrigin: porte, duration: 1.35, ease: "expo.in", immediateRender: false },
        1.75,
      )
      .to(svg, { filter: "blur(5px)", duration: 0.5, ease: "power1.in" }, 2.7)

      /* La page de choix prend le relais. */
      .call(() => ouvrirRef.current("intro", null), [], 3.0)
      .to(svg, { autoAlpha: 0, duration: 0.5, ease: "power1.out" }, 3.35);
    return i;
  };

  const entrerDansLaMaison = () => {
    if (etat.current === "intro") return;
    etat.current = "intro";
    if (mouvementReduit()) {
      ouvrir("intro");
      return;
    }
    gsap.killTweensOf(titre.current);
    gsap.to(seuil.current, { x: 0, y: 0, duration: 0.3 });
    const i = construireIntro();
    if (!i) {
      ouvrir("intro");
      return;
    }
    intro.current = i;
    i.play(0);
    // Un clic pendant l'intro la presse.
    const presser = () => {
      if (i.isActive()) i.timeScale(3);
    };
    setTimeout(() => addEventListener("pointerdown", presser, { once: true }), 300);
    i.eventCallback("onComplete", () => removeEventListener("pointerdown", presser));
  };

  /* Le menu se referme sur l'accueil sans qu'on ait choisi de pièce : on
     revient au nom. */
  useEffect(() => {
    if (ouvert || etat.current !== "intro" || chemin !== "/" || origine !== "intro") return;
    const id = setTimeout(() => {
      intro.current?.pause(0);
      intro.current?.kill();
      intro.current = null;
      gsap.set(toile.current, { autoAlpha: 0 });
      gsap.set(seuil.current, { pointerEvents: "auto" });
      arriverRef.current();
    }, 450);
    return () => clearTimeout(id);
  }, [ouvert, chemin, origine]);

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
          {NOM}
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

      {/* La toile de l'intro, au-dessus de tout (menu compris) : le logo à
          l'encre, et la photo de la page de choix vue à travers ses
          lettres. */}
      <svg ref={toile} className={styles.toile} aria-hidden="true">
        <defs>
          <clipPath id="maison-fenetre">
            <path data-fenetre d="" />
          </clipPath>
        </defs>
        <path data-encre className={styles.encre} d="" />
        <g clipPath="url(#maison-fenetre)">
          <image data-photo href={fond.src} preserveAspectRatio="xMidYMid slice" />
        </g>
      </svg>
    </main>
  );
}
