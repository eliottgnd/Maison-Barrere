"use client";

import { useEffect, useLayoutEffect, useRef } from "react";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { gsap, SplitText, mouvementReduit, survolPossible } from "@/lib/gsap";
import { useEntree, useMenu } from "@/components/menu/MenuProvider";
import Scene from "@/components/scene/Scene";
import ecran from "@/assets/intro/ecran.jpg";
import papier from "@/assets/intro/papier.jpg";
import verre from "@/assets/intro/verre.jpg";
import styles from "./accueil.module.css";

/* L'accueil : un nom au milieu d'une page crème.

   L'arrivée : un trait se trace au centre, le nom bascule dessus lettre à
   lettre, sort du flou, et le trait se retire.

   Survolé, le nom pâlit et laisse « Entrer » (les deux états de la
   maquette). Cliqué, chaque lettre du nom s'envole vers sa place dans le
   grand « MAISON BARRERE » vertical de l'intro — le petit nom devient la
   marque — pendant que les trois tirages se révèlent sur la table. Puis la
   marque bascule, la lumière monte, et le menu s'ouvre depuis le tirage
   central.

   Refermer le menu sans choisir de pièce ramène ici, au nom seul. */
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
  }>({});
  const etat = useRef<"repos" | "intro">("repos");

  /* `ouvrir` passé par une ref : la timeline est construite une fois. */
  const ouvrirRef = useRef(ouvrir);
  useEffect(() => {
    ouvrirRef.current = ouvrir;
  });

  useLayoutEffect(() => {
    const ctx = gsap.context(() => {
      const t = SplitText.create(titre.current, { type: "chars" });
      const e = SplitText.create(entrer.current, { type: "chars", mask: "chars" });
      const m = SplitText.create("[data-marque]", { type: "chars" });
      const lettres = t.chars as HTMLElement[];
      const marque = m.chars as HTMLElement[];

      gsap.set(e.chars, { yPercent: 100, autoAlpha: 0 });
      gsap.set("[data-marque]", { xPercent: -50, yPercent: -50, rotation: 90 });
      gsap.set(marque, { autoAlpha: 0 });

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

      /* L'intro. Les cibles des lettres sont lues au moment du clic
         (valeurs-fonctions, recalculées par `invalidate()`) : l'écran a pu
         changer de taille depuis le chargement. */
      const centre = (el: Element) => {
        const r = el.getBoundingClientRect();
        return { x: r.left + r.width / 2, y: r.top + r.height / 2, h: r.height, w: r.width };
      };
      const vol = (i: number, el: Element) => {
        const de = centre(el);
        const vers = centre(marque[i] ?? marque[marque.length - 1]);
        // La lettre de la marque est tournée de 90° : sa hauteur à l'écran
        // est sa largeur de boîte.
        return { dx: vers.x - de.x, dy: vers.y - de.y, k: vers.w / de.h };
      };

      const i = gsap.timeline({ paused: true });
      i.set(seuil.current, { zIndex: 5, pointerEvents: "none" })
        .to(e.chars, { yPercent: -100, autoAlpha: 0, duration: 0.4, ease: "power3.in", stagger: 0.025 }, 0)
        .to(lettres, { opacity: 1, filter: "blur(0px)", duration: 0.3, ease: "power1.out" }, 0)
        .to("[data-coin]", { autoAlpha: 0, duration: 0.4 }, 0)
        .set(intro.current, { autoAlpha: 1 }, 0.1)
        .fromTo("[data-voile]", { opacity: 0 }, { opacity: 0.1, duration: 1, ease: "power1.out" }, 0.1)
        /* Le nom s'envole vers la marque. */
        .to(
          lettres,
          {
            x: (n, el) => vol(n, el).dx,
            y: (n, el) => vol(n, el).dy,
            scale: (n, el) => vol(n, el).k,
            rotation: 90,
            duration: 1.35,
            ease: "bascule",
            stagger: { each: 0.035, from: "center" },
          },
          0.15,
        )
        /* Les tirages : le verre s'ouvre en fente depuis le centre, les deux
           autres glissent sur la table. */
        .fromTo(
          "[data-tirage='verre']",
          { clipPath: "inset(0% 50% 0% 50%)" },
          { clipPath: "inset(0% 0% 0% 0%)", duration: 1.4, ease: "bascule" },
          0.35,
        )
        .fromTo("[data-tirage='verre'] img", { scale: 1.4 }, { scale: 1, duration: 2, ease: "pose" }, 0.35)
        .fromTo(
          "[data-tirage='ecran']",
          { x: -320, y: 320, rotation: -18, autoAlpha: 0 },
          { x: 0, y: 0, rotation: 0, autoAlpha: 1, duration: 1.5, ease: "pose" },
          0.55,
        )
        .fromTo(
          "[data-tirage='papier']",
          { x: 440, y: -160, rotation: 14, autoAlpha: 0 },
          { x: 0, y: 0, rotation: 0, autoAlpha: 1, duration: 1.5, ease: "pose" },
          0.7,
        )
        /* À l'arrivée, chaque lettre passe la main à sa majuscule. */
        .to(marque, { autoAlpha: 1, duration: 0.35, ease: "power1.out", stagger: { each: 0.035, from: "center" } }, 1.3)
        .to(lettres, { autoAlpha: 0, duration: 0.35, ease: "power1.out", stagger: { each: 0.035, from: "center" } }, 1.3)
        /* Second temps : la marque bascule de 90° à 66,95°, la lumière monte. */
        .to("[data-marque]", { rotation: 66.95, duration: 1.15, ease: "bascule" }, 2.4)
        .to("[data-voile]", { opacity: 0.7, duration: 1.15, ease: "power2.inOut" }, 2.4)
        .to("[data-tirage]", { scale: 1.025, duration: 1.6, ease: "power1.inOut" }, 2.25)
        .call(
          () => {
            const v = racine.current?.querySelector("[data-tirage='verre']");
            ouvrirRef.current("intro", v?.getBoundingClientRect() ?? null);
          },
          [],
          3.05,
        );
      tl.current.intro = i;
    }, racine);
    return () => ctx.revert();
  }, []);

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
    gsap.to(titre.current, { x: 0, y: 0, duration: 0.3 });
    tl.current.arrivee?.progress(1);
    tl.current.intro?.invalidate().play(0);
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
