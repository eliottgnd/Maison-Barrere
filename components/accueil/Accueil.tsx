"use client";

import { useEffect, useLayoutEffect, useRef } from "react";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { gsap, SplitText, mouvementReduit, survolPossible } from "@/lib/gsap";
import { useEntree, useMenu } from "@/components/menu/MenuProvider";
import {
  cocktailsTable,
  grenadeLait,
  verreNoirBlanc,
  verreSatin,
  verreSpirale,
  verresCouches,
  verresMarbre,
} from "@/lib/photos";
import styles from "./accueil.module.css";

/* L'accueil : un nom au milieu d'une page crème.

   L'arrivée : le nom bascule lettre à lettre et sort du flou.

   Le survol : le nom se floute et s'efface d'un coup, « Entrer » sort du
   flou à sa place (les deux états de la maquette, sans l'étape à 10 %).
   La souris partie, le nom revient.

   Le clic, dans la veine des sites d'architecture et de mode du moment :
   1. « Maison » et « Barrere » s'écartent, un cadre s'ouvre entre eux ;
   2. les tirages de la maison y défilent comme un folioscope, un compteur
      monte de 00 à 100 ;
   3. le cadre se referme et les mots s'effacent ; la planche d'archives de
      la page de choix jaillit de là où il était.

   Un clic pendant l'intro la presse. Refermer le menu sans choisir de
   pièce ramène ici, au nom seul. */

const NOM = "Maison Barrere";

/* Les tirages du folioscope : les verres de la maison. */
const TIRAGES = [verresMarbre, verreNoirBlanc, cocktailsTable, grenadeLait, verreSpirale, verresCouches, verreSatin];

/* Le cadre, une fois ouvert entre les deux mots. */
const CADRE = { l: 132, h: 176 };

export default function Accueil() {
  const { ouvrir, ouvert, origine } = useMenu();
  const chemin = usePathname();
  const racine = useRef<HTMLElement>(null);
  const seuil = useRef<HTMLButtonElement>(null);
  const titre = useRef<HTMLSpanElement>(null);
  const entrer = useRef<HTMLSpanElement>(null);
  const indice = useRef<HTMLParagraphElement>(null);
  const minuteur = useRef<ReturnType<typeof setTimeout> | null>(null);
  const boucle = useRef<gsap.core.Timeline | null>(null);
  const decoupe = useRef<SplitText | null>(null);
  const galerie = useRef<HTMLDivElement>(null);
  const intro = useRef<gsap.core.Timeline | null>(null);
  const etat = useRef<"arrivee" | "repos" | "intro">("arrivee");

  /* `ouvrir` passé par une ref : la timeline n'en dépend pas. */
  const ouvrirRef = useRef(ouvrir);
  useEffect(() => {
    ouvrirRef.current = ouvrir;
  });

  /* L'invitation : si personne ne vient sur le nom, ses lettres ondulent
     de temps en temps et « Cliquer pour entrer » paraît dessous. Elle se
     tait dès qu'on survole ou qu'on clique. */
  const arreterIndice = () => {
    if (minuteur.current) clearTimeout(minuteur.current);
    minuteur.current = null;
    boucle.current?.kill();
    boucle.current = null;
    decoupe.current?.revert();
    decoupe.current = null;
    gsap.to(indice.current, { autoAlpha: 0, y: 4, duration: 0.25, ease: "power2.in", overwrite: true });
  };
  const programmerIndice = (delai = 2) => {
    arreterIndice();
    minuteur.current = setTimeout(() => {
      if (etat.current !== "repos" || seuil.current?.matches(":hover")) return;
      gsap.fromTo(indice.current, { autoAlpha: 0, y: 6 }, { autoAlpha: 1, y: 0, duration: 0.8, ease: "pose", overwrite: true });
      if (mouvementReduit() || !titre.current) return;
      decoupe.current = SplitText.create(titre.current, { type: "chars" });
      boucle.current = gsap
        .timeline({ repeat: -1, repeatDelay: 2.6, delay: 0.3 })
        .to(decoupe.current.chars, { y: -7, duration: 0.32, ease: "power2.out", stagger: 0.035 })
        .to(decoupe.current.chars, { y: 0, duration: 0.55, ease: "power2.inOut", stagger: 0.035 }, 0.2);
    }, delai * 1000);
  };
  useEffect(() => () => arreterIndice(), []);

  /* Le survol : le nom se floute et laisse « Entrer », et inversement.
     Rapide : la main n'attend pas. */
  const survoler = (oui: boolean) => {
    if (etat.current !== "repos") return;
    if (oui) arreterIndice();
    else programmerIndice(3);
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

  /* L'arrivée : découpée en lettres le temps de l'animation. */
  const arriver = () => {
    const el = titre.current;
    if (!el) return;
    gsap.killTweensOf([el, entrer.current]);
    gsap.set(el, { autoAlpha: 1, scale: 1, filter: "none" });
    gsap.set(entrer.current, { autoAlpha: 0 });
    etat.current = "arrivee";
    if (mouvementReduit()) {
      etat.current = "repos";
      programmerIndice();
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
          else programmerIndice();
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

  /* L'intro, construite au clic : le cadre se calcule sur l'écran. */
  const construireIntro = () => {
    const g = galerie.current;
    if (!g) return null;
    const W = innerWidth;
    const H = innerHeight;
    const q = <T extends Element>(s: string) => Array.from(g.querySelectorAll<T>(s));
    const cadre = g.querySelector<HTMLElement>("[data-cadre]")!;
    const ecart = g.querySelector<HTMLElement>("[data-ecart]")!;
    const vues = q<HTMLElement>("[data-vue]");
    const compteur = g.querySelector<HTMLElement>("[data-compteur]")!;

    /* Une seule grandeur pilote le cadre et l'écart entre les mots : le
       cadre est toujours au milieu, les mots toujours à 18 px de ses bords. */
    const ouverture = { l: 0, h: CADRE.h, r: 2 };
    const appliquer = () => {
      const x = (W - ouverture.l) / 2;
      const y = (H - ouverture.h) / 2;
      cadre.style.clipPath = `inset(${y}px ${x}px ${y}px ${x}px round ${ouverture.r}px)`;
      ecart.style.width = `${ouverture.l + (ouverture.l > 0 ? 36 : 12)}px`;
    };
    appliquer();
    const nombre = { n: 0 };

    const i = gsap.timeline({ paused: true });
    i.set(seuil.current, { pointerEvents: "none" })
      .to([titre.current, entrer.current], { autoAlpha: 0, filter: "blur(8px)", duration: 0.25, ease: "power2.in" }, 0)
      .to("[data-coin]", { autoAlpha: 0, duration: 0.3 }, 0)
      .set(g, { autoAlpha: 1 }, 0.1)
      .set(vues, { autoAlpha: 0 }, 0)

      /* Les deux mots, là où était le nom. */
      .fromTo(
        q("[data-mot]"),
        { autoAlpha: 0, filter: "blur(6px)", y: 8 },
        { autoAlpha: 1, filter: "blur(0px)", y: 0, duration: 0.45, ease: "power3.out", stagger: 0.05 },
        0.12,
      )

      /* 1. Le cadre s'ouvre entre eux. */
      .to(ouverture, { l: CADRE.l, duration: 0.8, ease: "bascule", onUpdate: appliquer }, 0.45)
      .fromTo(compteur, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.3 }, 0.5)
      .fromTo(
        nombre,
        { n: 0 },
        {
          n: 100,
          duration: 1.45,
          ease: "power1.inOut",
          onUpdate: () => {
            compteur.textContent = String(Math.round(nombre.n)).padStart(2, "0");
          },
        },
        0.5,
      );

    /* 2. Le folioscope. */
    vues.forEach((v, n) => {
      const t = 0.5 + n * 0.15;
      i.set(v, { autoAlpha: 1, zIndex: n + 1 }, t).fromTo(
        v.querySelector("img"),
        { scale: 1.18 },
        { scale: 1.05, duration: 0.6, ease: "power2.out" },
        t,
      );
    });

    /* 3. Le cadre se referme, et la planche d'archives de la page de
       choix jaillit de là où il était. */
    const fin = 0.5 + (vues.length - 1) * 0.15 + 0.3;
    i.to(compteur, { autoAlpha: 0, duration: 0.3 }, fin - 0.1)
      .to(ouverture, { l: 0, h: 0, duration: 0.6, ease: "bascule", onUpdate: appliquer }, fin)
      .to(q("[data-mot]"), { autoAlpha: 0, filter: "blur(6px)", duration: 0.4, ease: "power2.in", stagger: 0.04 }, fin)
      .call(() => ouvrirRef.current("intro", null), [], fin + 0.35)
      .set(g, { autoAlpha: 0 }, fin + 0.7);
    return i;
  };

  const entrerDansLaMaison = () => {
    if (etat.current === "intro") return;
    arreterIndice();
    etat.current = "intro";
    if (mouvementReduit()) {
      ouvrir("intro");
      return;
    }
    gsap.killTweensOf([titre.current, entrer.current]);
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
      gsap.set(galerie.current, { autoAlpha: 0 });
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

      <p ref={indice} className={styles.indice} aria-hidden="true">
        <span className={styles.indiceSouris}>Cliquer pour entrer</span>
        <span className={styles.indiceDoigt}>Toucher pour entrer</span>
      </p>

      <p className={`${styles.coin} ${styles.coinGauche}`} data-coin data-entree>
        Tableware &amp; Furniture
      </p>
      <p className={`${styles.coin} ${styles.coinDroit}`} data-coin data-entree>
        Marseille · Barcelone
      </p>

      {/* L'intro : le cadre et ses tirages, au-dessus de tout (menu
          compris) ; les deux mots de part et d'autre. */}
      <div ref={galerie} className={styles.galerie} aria-hidden="true">
        <div className={styles.cadre} data-cadre>
          {TIRAGES.map((img, n) => (
            <div key={n} className={styles.vue} data-vue>
              <Image src={img} alt="" fill sizes="264px" loading="eager" className={styles.photo} />
            </div>
          ))}
        </div>
        <div className={styles.mots}>
          <span className={styles.mot} data-mot>
            Maison
          </span>
          <span className={styles.ecart} data-ecart />
          <span className={styles.mot} data-mot>
            Barrere
          </span>
        </div>
        <span className={styles.compteur} data-compteur>
          00
        </span>
      </div>
    </main>
  );
}
