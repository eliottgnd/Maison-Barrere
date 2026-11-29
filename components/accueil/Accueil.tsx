"use client";

import { useEffect, useLayoutEffect, useRef } from "react";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { gsap, SplitText, mouvementReduit, survolPossible } from "@/lib/gsap";
import { useEntree, useMenu } from "@/components/menu/MenuProvider";
import Scene, { LARGEUR, HAUTEUR } from "@/components/scene/Scene";
import { BARRERE, LOGO_HAUTEUR, LOGO_LARGEUR, MAISON, MOT_HAUTEUR, SIGNATURE } from "@/lib/logo";
import ecran from "@/assets/intro/ecran.jpg";
import papier from "@/assets/intro/papier.jpg";
import verre from "@/assets/intro/verre.jpg";
import styles from "./accueil.module.css";

/* L'accueil : un nom au milieu d'une page crème.

   L'arrivée : un trait se trace au centre, le nom bascule dessus lettre à
   lettre, sort du flou, et le trait se retire.

   Survolé, le nom pâlit et laisse « Entrer » (les deux états de la
   maquette).

   Cliqué, l'intro. La maquette en donne deux images ; on en fait une
   histoire, à la manière du signe d'Ashenstar qui se change en « Infos » :
   1. le logo de la maison se trace au pinceau à la place du nom, puis
      l'encre le remplit ;
   2. ses trois morceaux (MAISON, BARRERE, la signature) se déforment
      chacun en une feuille de papier, qui va se poser sur la table à sa
      place dans la maquette ;
   3. les photos se développent sur les feuilles ;
   4. « MAISON BARRERE » s'écrit en grand, à la verticale, puis bascule à
      66,95° pendant que la lumière monte ;
   5. le menu s'ouvre depuis le tirage central.

   Un clic pendant l'intro la presse. Refermer le menu sans choisir de
   pièce ramène ici, au nom seul. */

/* Les trois feuilles, aux places des tirages de la maquette (plateau de
   1280 × 832), avec leur inclinaison. */
const FEUILLES = {
  ecran: { x: 20, y: 426, l: 487, h: 644.377, angle: 4 },
  papier: { x: 440, y: 158, l: 820, h: 653, angle: -5 },
  verre: { x: 440, y: 20, l: 610, h: 791, angle: 0 },
} as const;

type Nom = keyof typeof FEUILLES;

/* Les morceaux du logo, et la feuille que chacun devient. */
const MORCEAUX: { nom: Nom; trace: string }[] = [
  { nom: "ecran", trace: SIGNATURE },
  { nom: "papier", trace: BARRERE },
  { nom: "verre", trace: MAISON },
];

/** Le rectangle d'une feuille, tourné autour de son centre, en tracé. */
function feuille({ x, y, l, h, angle }: (typeof FEUILLES)[Nom]): string {
  const cx = x + l / 2;
  const cy = y + h / 2;
  const a = (angle * Math.PI) / 180;
  const coin = (dx: number, dy: number) => {
    const px = cx + dx * Math.cos(a) - dy * Math.sin(a);
    const py = cy + dx * Math.sin(a) + dy * Math.cos(a);
    return `${px.toFixed(1)},${py.toFixed(1)}`;
  };
  return `M${coin(-l / 2, -h / 2)} L${coin(l / 2, -h / 2)} L${coin(l / 2, h / 2)} L${coin(-l / 2, h / 2)} Z`;
}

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
  const intro = useRef<HTMLDivElement>(null);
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
      gsap.set("[data-marque]", { xPercent: -50, yPercent: -50, rotation: 90 });

      /* L'arrivée. */
      tl.current.arrivee = gsap
        .timeline({ paused: true })
        .set(titre.current, { autoAlpha: 1 })
        .fromTo("[data-trait]", { scaleX: 0 }, { scaleX: 1, duration: 0.9, ease: "bascule" })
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
          0.45,
        )
        .to("[data-trait]", { scaleX: 0, transformOrigin: "100% 50%", duration: 0.8, ease: "bascule" }, 1.35)
        .fromTo("[data-coin]", { autoAlpha: 0, y: 8 }, { autoAlpha: 1, y: 0, duration: 1, ease: "pose", stagger: 0.1 }, 1.5);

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
     affiché, et cet endroit dépend de l'écran. */
  const construireIntro = () => {
    const plateau = intro.current?.querySelector<HTMLElement>("[data-plateau-feuilles]");
    const nom = titre.current;
    if (!plateau || !nom) return null;

    // Du rectangle du nom à l'écran, au repère du plateau de 1280 × 832.
    const p = plateau.getBoundingClientRect();
    const s = p.width / LARGEUR;
    const r = nom.getBoundingClientRect();
    const largeur = Math.max(r.width * 1.6, 300) / s;
    const k = largeur / LOGO_LARGEUR;
    const cx = (r.left + r.width / 2 - p.left) / s;
    const cy = (r.top + r.height / 2 - p.top) / s;
    const tx = cx - (LOGO_LARGEUR * k) / 2;
    const ty = cy - (LOGO_HAUTEUR * k) / 2;

    const q = (sel: string) => intro.current!.querySelectorAll<SVGPathElement | HTMLElement>(sel);
    const formes = MORCEAUX.map((m) => {
      const el = intro.current!.querySelector<SVGPathElement>(`[data-forme='${m.nom}']`)!;
      el.setAttribute("d", placer(m.trace, k, tx, ty));
      return { el, cible: feuille(FEUILLES[m.nom]) };
    });
    const traits = formes.map((f) => f.el);
    const lettres = tl.current.lettres ?? [];
    const sorties = tl.current.sorties ?? [];

    const i = gsap.timeline({ paused: true });
    i.set(seuil.current, { pointerEvents: "none" })
      .to(sorties, { yPercent: -100, autoAlpha: 0, duration: 0.4, ease: "power3.in", stagger: 0.025 }, 0)
      .to("[data-coin]", { autoAlpha: 0, duration: 0.4 }, 0)
      .to(lettres, { autoAlpha: 0, filter: "blur(6px)", duration: 0.45, ease: "power2.in", stagger: { each: 0.02, from: "center" } }, 0)
      .set(intro.current, { autoAlpha: 1 }, 0.15)

      /* 1. Le logo se trace, puis l'encre le remplit. */
      .fromTo(
        traits,
        { drawSVG: "0%", fillOpacity: 0, strokeOpacity: 1, fill: "#0b0b0b" },
        { drawSVG: "100%", duration: 0.95, ease: "power1.inOut", stagger: 0.1 },
        0.25,
      )
      .to(traits, { fillOpacity: 1, duration: 0.3, ease: "power2.in" }, 1.1)
      .to(traits, { strokeOpacity: 0, duration: 0.3 }, 1.3)

      /* 2. Chaque morceau devient une feuille et va se poser à sa place. */
      .addLabel("feuilles", 1.55);
    formes.forEach((f, n) => {
      i.to(
        f.el,
        { morphSVG: { shape: f.cible, shapeIndex: "auto" }, duration: 1.35, ease: "bascule" },
        `feuilles+=${n * 0.12}`,
      )
        // Les lettres en trop ne laissent pas de fil : la feuille finale est
        // un rectangle net.
        .set(f.el, { attr: { d: f.cible } }, `feuilles+=${1.35 + n * 0.12}`);
    });
    i.to(traits, { fill: "#f1ede3", duration: 0.9, ease: "power1.inOut" }, "feuilles+=0.35")
      .fromTo(q("[data-ombre-feuille] feDropShadow, #ombre-feuille feDropShadow"), { attr: { floodOpacity: 0 } }, { attr: { floodOpacity: 0.22 }, duration: 0.8 }, "feuilles+=0.7")
      .fromTo("[data-voile]", { opacity: 0 }, { opacity: 0.1, duration: 1, ease: "power1.out" }, "feuilles+=0.6")

      /* 3. Les photos se développent sur les feuilles. */
      .addLabel("photos", "feuilles+=1.45")
      .fromTo(
        q("[data-tirage]"),
        { autoAlpha: 0, clipPath: "inset(0% 0% 100% 0%)" },
        { autoAlpha: 1, clipPath: "inset(0% 0% 0% 0%)", duration: 1.1, ease: "bascule", stagger: 0.12 },
        "photos",
      )
      .fromTo(q("[data-tirage] img"), { scale: 1.18 }, { scale: 1, duration: 1.8, ease: "pose", stagger: 0.12 }, "photos")

      /* 4. Le nom s'écrit à la verticale, puis bascule. */
      .addLabel("marque", "photos+=0.55")
      .set("[data-marque]", { autoAlpha: 1 }, "marque")
      .fromTo(
        "[data-marque-trait]",
        { drawSVG: "0%", fillOpacity: 0, strokeOpacity: 1 },
        { drawSVG: "100%", duration: 1.1, ease: "power1.inOut" },
        "marque",
      )
      .to("[data-marque-trait]", { fillOpacity: 1, duration: 0.3, ease: "power2.in" }, "marque+=0.95")
      .to("[data-marque-trait]", { strokeOpacity: 0, duration: 0.3 }, "marque+=1.2")
      .to("[data-marque]", { rotation: 66.95, duration: 1.15, ease: "bascule" }, "marque+=1.35")
      .to("[data-voile]", { opacity: 0.7, duration: 1.15, ease: "power2.inOut" }, "marque+=1.35")
      .to(q("[data-tirage], [data-ombre-feuille]"), { scale: 1.02, transformOrigin: "50% 50%", duration: 1.6, ease: "power1.inOut" }, "marque+=1.2")

      /* 5. Le menu s'ouvre depuis le tirage central. */
      .call(
        () => {
          const v = intro.current?.querySelector("[data-tirage='verre']");
          ouvrirRef.current("intro", v?.getBoundingClientRect() ?? null);
        },
        [],
        "marque+=2.05",
      );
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
  };

  /* Un clic pendant l'intro la presse. */
  const presser = () => tl.current.intro?.timeScale(3.5);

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
        <span className={styles.trait} data-trait aria-hidden="true" />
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

      <div ref={intro} className={styles.intro} aria-hidden="true" onClick={presser}>
        <Scene mode="couvrir" foyer={[0.5, 0.5]}>
          <div className={styles.calque} data-plateau-feuilles>
            {/* Les feuilles : d'abord le logo, puis du papier. */}
            <svg className={styles.feuilles} width={LARGEUR} height={HAUTEUR} viewBox={`0 0 ${LARGEUR} ${HAUTEUR}`}>
              <defs>
                <filter id="ombre-feuille" x="-10%" y="-10%" width="120%" height="125%">
                  <feDropShadow dx="0" dy="10" stdDeviation="14" floodColor="#000" floodOpacity="0.22" />
                </filter>
              </defs>
              {MORCEAUX.map((m) => (
                <g key={m.nom} filter="url(#ombre-feuille)" data-ombre-feuille>
                  <path data-forme={m.nom} className={styles.forme} d="" />
                </g>
              ))}
            </svg>
          </div>
          <div className={styles.ecran} data-tirage="ecran">
            <div className={styles.incline}>
              <Image src={ecran} alt="" fill sizes="490px" className={styles.photo} />
            </div>
          </div>
          <div className={styles.papier} data-tirage="papier">
            <div className={styles.incline}>
              <Image src={papier} alt="" fill sizes="820px" className={styles.photo} />
            </div>
          </div>
          <div className={styles.verre} data-tirage="verre">
            <Image src={verre} alt="" fill sizes="610px" className={styles.photo} />
          </div>
        </Scene>
        <div className={styles.voile} data-voile />
        <div className={styles.marqueCadre}>
          <Scene mode="couvrir" foyer={[0.5, 0.5]} className={styles.marqueScene}>
            <svg
              className={styles.marque}
              data-marque
              width="791"
              height={(791 * MOT_HAUTEUR) / LOGO_LARGEUR}
              viewBox={`0 0 ${LOGO_LARGEUR} ${MOT_HAUTEUR}`}
              aria-hidden="true"
            >
              <path data-marque-trait className={styles.marqueTrait} d={`${MAISON} ${BARRERE}`} />
            </svg>
          </Scene>
        </div>
        <div className={styles.grain} />
      </div>
    </main>
  );
}
