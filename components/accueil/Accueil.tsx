"use client";

import { useEffect, useLayoutEffect, useRef } from "react";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { gsap, SplitText, mouvementReduit } from "@/lib/gsap";
import { useEntree, useMenu } from "@/components/menu/MenuProvider";
import Scene from "@/components/scene/Scene";
import ecran from "@/assets/intro/ecran.jpg";
import papier from "@/assets/intro/papier.jpg";
import verre from "@/assets/intro/verre.jpg";
import styles from "./accueil.module.css";

/* L'accueil : un nom au milieu d'une page crème.

   Survolé, le nom s'efface et laisse « Entrer ». Cliqué, l'intro se joue —
   trois tirages se posent sur la table, « MAISON BARRERE » se lit à la
   verticale puis bascule, la lumière monte, et le menu s'ouvre par-dessus.

   Refermer le menu sans choisir de pièce ramène ici, au nom seul. */
export default function Accueil() {
  const { ouvrir, ouvert, origine } = useMenu();
  const chemin = usePathname();
  const racine = useRef<HTMLElement>(null);
  const titre = useRef<HTMLSpanElement>(null);
  const entrer = useRef<HTMLSpanElement>(null);
  const intro = useRef<HTMLDivElement>(null);
  const tl = useRef<{
    arrivee?: gsap.core.Timeline;
    survol?: gsap.core.Timeline;
    intro?: gsap.core.Timeline;
  }>({});
  const etat = useRef<"repos" | "intro">("repos");

  /* `ouvrir` passé par une ref : la timeline est construite une fois. */
  const ouvrirRef = useRef(ouvrir);
  useEffect(() => {
    ouvrirRef.current = ouvrir;
  });

  useLayoutEffect(() => {
    const ctx = gsap.context(() => {
      const t = SplitText.create(titre.current, { type: "chars", mask: "chars" });
      const e = SplitText.create(entrer.current, { type: "chars", mask: "chars" });
      const m = SplitText.create("[data-marque]", { type: "chars", mask: "chars" });

      gsap.set(e.chars, { yPercent: 100, autoAlpha: 0 });
      gsap.set("[data-marque]", { xPercent: -50, yPercent: -50, rotation: 90 });

      /* L'arrivée : le nom monte lettre à lettre. */
      tl.current.arrivee = gsap
        .timeline({ paused: true })
        .set(titre.current, { autoAlpha: 1 })
        .from(t.chars, { yPercent: 105, duration: 1.3, ease: "pose", stagger: 0.035 });

      /* Le survol, en deux temps comme la maquette : le nom pâlit à 10 %
         pendant que « Entrer » monte, puis disparaît tout à fait. */
      tl.current.survol = gsap
        .timeline({ paused: true })
        .to(t.chars, { opacity: 0.1, duration: 0.45, ease: "power2.out", stagger: { each: 0.02, from: "center" } })
        .to(e.chars, { yPercent: 0, autoAlpha: 1, duration: 0.7, ease: "pose", stagger: 0.035 }, 0.08)
        .to(t.chars, { opacity: 0, duration: 0.5, ease: "power1.inOut" }, 0.75);

      /* L'intro. */
      const i = gsap.timeline({ paused: true });
      i.to(e.chars, { yPercent: -100, autoAlpha: 0, duration: 0.45, ease: "power3.in", stagger: 0.025 })
        .to(t.chars, { opacity: 0, duration: 0.3 }, 0)
        .set(intro.current, { autoAlpha: 1 }, 0.2)
        .fromTo("[data-voile]", { opacity: 0 }, { opacity: 0.1, duration: 1, ease: "power1.out" }, 0.2)
        .fromTo(
          "[data-tirage='ecran']",
          { x: -280, y: 360, rotation: -16, autoAlpha: 0 },
          { x: 0, y: 0, rotation: 0, autoAlpha: 1, duration: 1.5, ease: "pose" },
          0.25,
        )
        .fromTo(
          "[data-tirage='papier']",
          { x: 420, y: -140, rotation: 14, autoAlpha: 0 },
          { x: 0, y: 0, rotation: 0, autoAlpha: 1, duration: 1.5, ease: "pose" },
          0.4,
        )
        .fromTo(
          "[data-tirage='verre']",
          { clipPath: "inset(100% 0% 0% 0%)", y: 90 },
          { clipPath: "inset(0% 0% 0% 0%)", y: 0, duration: 1.35, ease: "bascule" },
          0.55,
        )
        .fromTo("[data-tirage='verre'] img", { scale: 1.3 }, { scale: 1, duration: 2, ease: "pose" }, 0.55)
        .from(m.chars, { yPercent: 105, duration: 1.1, ease: "pose", stagger: 0.04 }, 1.05)
        /* Second temps : le nom bascule de 90° à 66,95°, la lumière monte. */
        .to("[data-marque]", { rotation: 66.95, duration: 1.15, ease: "bascule" }, 2.45)
        .to("[data-voile]", { opacity: 0.7, duration: 1.15, ease: "power2.inOut" }, 2.45)
        .to("[data-tirage]", { scale: 1.025, duration: 1.6, ease: "power1.inOut" }, 2.3)
        .addLabel("fin", 3.4);
      i.call(() => ouvrirRef.current("intro"), [], "fin-=0.35");
      tl.current.intro = i;
    }, racine);
    return () => ctx.revert();
  }, []);

  useEntree(() => {
    if (mouvementReduit()) tl.current.arrivee?.progress(1);
    else tl.current.arrivee?.play(0);
  });

  /* Le menu se referme sur l'accueil sans qu'on ait choisi de pièce : on
     revient au nom. */
  useEffect(() => {
    if (ouvert || etat.current !== "intro" || chemin !== "/" || origine !== "intro") return;
    const id = setTimeout(() => {
      etat.current = "repos";
      tl.current.intro?.pause(0);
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
    tl.current.arrivee?.progress(1);
    tl.current.intro?.play(0);
  };

  return (
    <main ref={racine} className={styles.accueil}>
      <h1 className="sr-only">Maison Barrere</h1>

      <button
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

      <div ref={intro} className={styles.intro} aria-hidden="true">
        <Scene mode="couvrir" foyer={[0.45, 0.5]}>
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
          <Scene mode="couvrir" foyer={[0.45, 0.5]} className={styles.marqueScene}>
            <p className={styles.marque} data-marque>
              MAISON BARRERE
            </p>
          </Scene>
        </div>
        <div className={styles.grain} />
      </div>
    </main>
  );
}
