"use client";

import { useLayoutEffect, useRef } from "react";
import Image, { type StaticImageData } from "next/image";
import { gsap, mouvementReduit } from "@/lib/gsap";
import styles from "./paquets.module.css";

/* Les paquets de photos du manifeste.

   Le texte porte de petites vignettes, glissées entre les mots. Survoler
   une vignette (ou la presser du doigt) en fait sortir un paquet de
   tirages : il grandit depuis la vignette, se pose sous le pointeur et le
   suit, pendant que la carte du dessus passe derrière les autres, l'une
   après l'autre. Le texte s'efface pour lui laisser la place. On peut
   l'emporter en gardant le bouton (ou le doigt) appuyé ; au lâcher, il se
   replie dans sa vignette.

   Ce composant pose la couche des paquets, fixée à l'écran, et écoute les
   vignettes (`[data-vignette="id"]`) dans `zone`. */

export type Paquet = { id: string; images: StaticImageData[] };

const L = 250;
const H = 172;

/** La place de la k-ième carte dans le paquet. */
function place(k: number) {
  return {
    x: k * 14,
    y: -k * 10,
    rotation: [-2, 5, -7, 8, -3][k % 5],
    scale: 1 - k * 0.05,
  };
}

export default function Paquets({
  paquets,
  zone,
  lignes,
}: {
  paquets: Paquet[];
  zone: React.RefObject<HTMLElement | null>;
  /** Le sélecteur des lignes du texte, qui s'effacent en vague. */
  lignes?: string;
}) {
  const couche = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const z = zone.current;
    const c = couche.current;
    if (!z || !c) return;
    const reduit = mouvementReduit();
    const d = (s: number) => (reduit ? 0 : s);

    type Actif = {
      id: string;
      vignette: HTMLElement;
      groupe: HTMLElement;
      cartes: HTMLElement[];
      ordre: number[];
      minuterie: number;
      sx: (v: number) => void;
      sy: (v: number) => void;
      sr: (v: number) => void;
      decalage: number;
    };
    let actif: Actif | null = null;
    let tenu = false;
    let dernierX = 0;

    /* La vague : chaque ligne s'efface (ou revient) avec un retard qui
       grandit avec sa distance à la vignette touchée. */
    const vague = (depuis: HTMLElement) => {
      if (!lignes) return;
      const cy = depuis.getBoundingClientRect().top;
      for (const l of z.querySelectorAll<HTMLElement>(lignes)) {
        const dy = Math.abs(l.getBoundingClientRect().top - cy);
        l.style.transitionDelay = reduit ? "0ms" : `${Math.min(dy * 0.9, 380)}ms`;
      }
    };

    /* Le paquet reste entier dans la fenêtre. */
    const borneX = (x: number) => gsap.utils.clamp(L / 2 + 12, innerWidth - L / 2 - 24, x);
    const borneY = (y: number) => gsap.utils.clamp(H / 2 + 24, innerHeight - H / 2 - 12, y);

    const ranger = (a: Actif) => {
      a.ordre.forEach((n, k) => {
        a.cartes[n].style.zIndex = String(a.cartes.length - k);
        gsap.to(a.cartes[n], { ...place(k), duration: d(0.6), ease: "pose", overwrite: "auto" });
      });
    };

    /* La carte du dessus passe derrière. */
    const battre = (a: Actif) => {
      const dessus = a.cartes[a.ordre[0]];
      gsap.to(dessus, {
        x: 150,
        y: -26,
        rotation: 14,
        duration: d(0.3),
        ease: "power2.in",
        overwrite: "auto",
        onComplete: () => {
          a.ordre.push(a.ordre.shift()!);
          ranger(a);
        },
      });
    };

    const activer = (vignette: HTMLElement, x: number, y: number, doigt: boolean) => {
      const id = vignette.dataset.vignette!;
      if (actif?.id === id) return;
      if (actif) desactiver(true);
      const groupe = c.querySelector<HTMLElement>(`[data-groupe="${id}"]`);
      if (!groupe) return;
      const cartes = Array.from(groupe.children) as HTMLElement[];
      const decalage = doigt ? -120 : 0;
      x = borneX(x);
      y = borneY(y + decalage) - decalage;
      gsap.killTweensOf([groupe, ...cartes]);
      gsap.set(groupe, { x, y: y + decalage, autoAlpha: 1 });
      const a: Actif = {
        id,
        vignette,
        groupe,
        cartes,
        ordre: cartes.map((_, i) => i),
        minuterie: 0,
        sx: gsap.quickTo(groupe, "x", { duration: d(0.55), ease: "power3.out" }),
        sy: gsap.quickTo(groupe, "y", { duration: d(0.55), ease: "power3.out" }),
        sr: gsap.quickTo(groupe, "rotation", { duration: d(0.7), ease: "power3.out" }),
        decalage,
      };
      actif = a;
      vague(vignette);
      z.dataset.actif = "";
      vignette.dataset.allumee = "";

      // Les cartes sortent de la vignette.
      const r = vignette.getBoundingClientRect();
      const k = r.width / L;
      cartes.forEach((carte, i) => {
        carte.style.zIndex = String(cartes.length - i);
        gsap.fromTo(
          carte,
          { x: r.left + r.width / 2 - x, y: r.top + r.height / 2 - (y + decalage), scale: k, rotation: 0, autoAlpha: 1 },
          { ...place(i), duration: d(0.65), ease: "pose", delay: i * 0.035 },
        );
      });
      if (!reduit) a.minuterie = window.setInterval(() => battre(a), 950);
    };

    /* Le paquet se replie dans sa vignette. */
    function desactiver(vite = false) {
      const a = actif;
      if (!a) return;
      actif = null;
      clearInterval(a.minuterie);
      vague(a.vignette);
      delete z!.dataset.actif;
      delete a.vignette.dataset.allumee;
      const r = a.vignette.getBoundingClientRect();
      const gx = Number(gsap.getProperty(a.groupe, "x"));
      const gy = Number(gsap.getProperty(a.groupe, "y"));
      gsap.killTweensOf(a.groupe);
      gsap.to(a.groupe, { rotation: 0, duration: d(0.4), ease: "power2.out" });
      a.cartes.forEach((carte) => {
        gsap.to(carte, {
          x: r.left + r.width / 2 - gx,
          y: r.top + r.height / 2 - gy,
          scale: r.width / L,
          rotation: 0,
          duration: d(vite ? 0.25 : 0.5),
          ease: "power3.inOut",
          overwrite: "auto",
          onComplete: () => {
            gsap.set(carte, { autoAlpha: 0 });
          },
        });
      });
    }

    const vignetteSous = (t: EventTarget | null) =>
      t instanceof Element ? t.closest<HTMLElement>("[data-vignette]") : null;

    const survol = (e: PointerEvent) => {
      if (e.pointerType !== "mouse" || tenu) return;
      const v = vignetteSous(e.target);
      if (v) activer(v, e.clientX, e.clientY, false);
    };
    const sortie = (e: PointerEvent) => {
      if (e.pointerType !== "mouse" || tenu || !actif) return;
      if (vignetteSous(e.relatedTarget) === actif.vignette) return;
      desactiver();
    };
    const appui = (e: PointerEvent) => {
      const v = vignetteSous(e.target);
      if (!v) return;
      e.preventDefault();
      tenu = true;
      activer(v, e.clientX, e.clientY, e.pointerType !== "mouse");
    };
    const bouger = (e: PointerEvent) => {
      const vx = e.clientX - dernierX;
      dernierX = e.clientX;
      if (!actif) return;
      actif.sx(borneX(e.clientX));
      actif.sy(borneY(e.clientY + actif.decalage));
      // Le paquet penche dans le sens du geste, comme tenu à la main.
      actif.sr(gsap.utils.clamp(-14, 14, vx * 0.6));
    };
    const lacher = (e: PointerEvent) => {
      if (!tenu) return;
      tenu = false;
      // À la souris, si l'on relâche sur la vignette, le paquet reste.
      if (e.pointerType === "mouse" && actif && vignetteSous(e.target) === actif.vignette) return;
      desactiver();
    };

    z.addEventListener("pointerover", survol);
    z.addEventListener("pointerout", sortie);
    z.addEventListener("pointerdown", appui);
    addEventListener("pointermove", bouger, { passive: true });
    addEventListener("pointerup", lacher);
    addEventListener("pointercancel", lacher);
    return () => {
      if (actif) clearInterval(actif.minuterie);
      z.removeEventListener("pointerover", survol);
      z.removeEventListener("pointerout", sortie);
      z.removeEventListener("pointerdown", appui);
      removeEventListener("pointermove", bouger);
      removeEventListener("pointerup", lacher);
      removeEventListener("pointercancel", lacher);
    };
  }, [zone, lignes]);

  return (
    <div ref={couche} className={styles.couche} aria-hidden="true">
      {paquets.map((p) => (
        <div key={p.id} className={styles.groupe} data-groupe={p.id}>
          {p.images.map((img, i) => (
            <div key={i} className={styles.carte} style={{ width: L, height: H, marginLeft: -L / 2, marginTop: -H / 2 }}>
              <Image src={img} alt="" fill sizes={`${L * 2}px`} quality={90} className={styles.image} />
            </div>
          ))}
        </div>
      ))}
    </div>
  );
}

/** La vignette glissée dans le texte : la première image du paquet. */
export function Vignette({ paquet, label }: { paquet: Paquet; label: string }) {
  return (
    <span className={styles.vignette} data-vignette={paquet.id} role="img" aria-label={label}>
      <Image src={paquet.images[0]} alt="" fill sizes="64px" className={styles.image} draggable={false} />
    </span>
  );
}
