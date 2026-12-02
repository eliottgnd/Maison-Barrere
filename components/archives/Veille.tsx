"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import Image, { type StaticImageData } from "next/image";
import { gsap, mouvementReduit } from "@/lib/gsap";
import { useMenu } from "@/components/menu/MenuProvider";
import * as photos from "@/lib/photos";
import paysage from "@/assets/a-propos/paysage.jpg";
import verreContact from "@/assets/contact/verre.jpg";
import { ARCHIVES } from "./donnees";
import styles from "./veille.module.css";

/* La veille des archives : après cinq secondes sans un geste, la table
   s'efface et un paquet de tirages se met à jouer, d'après la vidéo de
   référence (cosmos.so) :

   1. une rosace qui tourne, se resserre et s'ouvre ;
   2. les tirages éclatent dans l'espace, à toutes les profondeurs ;
   3. ils se rangent en colonne ;
   4. se rassemblent en un seul tirage ;
   5. s'ouvrent en éventail de fines tranches ;
   6. couvrent l'écran en mosaïque, puis se replient, et tout recommence.

   Le moindre geste (souris, doigt, molette, clavier) l'arrête : les tirages
   s'effacent et la table revient. */

const ATTENTE = 5000;

/* Toutes les photos du site, sauf celles de Juliette, chacune une seule
   fois : les projets des archives, les photos de la maison, la maison de
   famille et le tirage du contact. Une même image servie deux fois (un
   projet et sa photo de verres) n'est comptée qu'une fois, et les photos
   prises en série (« …Deux ») sont écartées de leur jumelle dans le paquet. */
const IMAGES: StaticImageData[] = (() => {
  const marque = Object.entries(photos).filter(([nom]) => !nom.startsWith("juliette"));
  const simples = marque.filter(([nom]) => !nom.endsWith("Deux")).map(([, img]) => img as StaticImageData);
  const series = marque.filter(([nom]) => nom.endsWith("Deux")).map(([, img]) => img as StaticImageData);
  const toutes = [...ARCHIVES.map((a) => a.image), ...simples, paysage, verreContact, ...series];
  const vues = new Set<string>();
  return toutes.filter((img) => !vues.has(img.src) && vues.add(img.src));
})();

export default function Veille({ table }: { table: React.RefObject<HTMLElement | null> }) {
  const { ouvert } = useMenu();
  const [actif, setActif] = useState(false);
  const scene = useRef<HTMLDivElement>(null);
  const tl = useRef<gsap.core.Timeline | null>(null);
  const minuteur = useRef<ReturnType<typeof setTimeout> | null>(null);
  const actifRef = useRef(false);
  const ouvertRef = useRef(ouvert);
  useEffect(() => {
    ouvertRef.current = ouvert;
  });

  const arreter = useCallback(() => {
    if (!actifRef.current) return;
    actifRef.current = false;
    const s = scene.current;
    gsap.to(s, {
      autoAlpha: 0,
      scale: 0.96,
      duration: 0.5,
      ease: "power2.in",
      onComplete: () => {
        tl.current?.kill();
        tl.current = null;
        setActif(false);
      },
    });
    gsap.to(table.current, { autoAlpha: 1, duration: 0.7, ease: "power2.out", delay: 0.25 });
  }, [table]);

  /* Le guet : chaque geste remet le compte à zéro (et arrête la veille). */
  useEffect(() => {
    if (mouvementReduit()) return;
    const relancer = () => {
      if (minuteur.current) clearTimeout(minuteur.current);
      minuteur.current = setTimeout(() => {
        if (document.hidden || ouvertRef.current || actifRef.current) return;
        if (!document.querySelector("[data-carte]")) return;
        actifRef.current = true;
        setActif(true);
      }, ATTENTE);
    };
    const geste = () => {
      arreter();
      relancer();
    };
    const evts = ["pointermove", "pointerdown", "wheel", "keydown", "touchstart", "scroll"] as const;
    for (const e of evts) addEventListener(e, geste, { passive: true });
    relancer();
    return () => {
      for (const e of evts) removeEventListener(e, geste);
      if (minuteur.current) clearTimeout(minuteur.current);
    };
  }, [arreter]);

  useEffect(() => {
    if (ouvert) arreter();
  }, [ouvert, arreter]);

  /* La chorégraphie, construite à chaque réveil sur la taille de l'écran. */
  useLayoutEffect(() => {
    if (!actif) return;
    const s = scene.current;
    if (!s) return;
    const cartes = Array.from(s.querySelectorAll<HTMLElement>("[data-carte-veille]"));
    const roue = s.querySelector<HTMLElement>("[data-roue]");
    const vw = innerWidth;
    const vh = innerHeight;
    const vmin = Math.min(vw, vh);
    const w = Math.max(56, vmin * 0.11);
    const h = (w * 4) / 3;
    s.style.setProperty("--w", `${w}px`);
    s.style.setProperty("--h", `${h}px`);
    const n = cartes.length;
    const milieu = (n - 1) / 2;
    const hasard = gsap.utils.random;

    // La mosaïque : le plus de cases possible pour couvrir l'écran avec
    // le paquet.
    let cols = 14;
    for (; cols > 3; cols--) {
      const cw = vw / cols;
      if (cols * Math.ceil(vh / ((cw * 4) / 3)) <= n) break;
    }
    const cw = vw / cols;
    const ch = (cw * 4) / 3;
    const rows = Math.ceil(vh / ch);

    const anneau = (r: number) => ({
      x: (i: number) => Math.cos((i / n) * Math.PI * 2) * r,
      y: (i: number) => Math.sin((i / n) * Math.PI * 2) * r,
      rotation: (i: number) => (i / n) * 360 + 90 + 28,
    });
    const R = vmin * 0.2;

    gsap.to(table.current, { autoAlpha: 0, duration: 0.6, ease: "power2.inOut" });
    gsap.fromTo(s, { autoAlpha: 0, scale: 1 }, { autoAlpha: 1, duration: 0.4 });
    gsap.set(cartes, { x: 0, y: 0, scale: 0, rotation: 0, zIndex: (i) => i });

    const t = gsap.timeline({ repeat: -1, defaults: { ease: "pose" } });
    t
      // 1. la rosace. Les décalages sont des durées totales (`amount`) :
      // l'enchaînement ne dépend pas du nombre de photos, et chaque geste
      // commence quand le précédent est fini, sinon ils se contrarient.
      .set(roue, { rotation: 0 })
      .to(cartes, { ...anneau(R), scale: 1, duration: 1.1, stagger: { amount: 0.9, from: "start" } }, 0)
      .to(roue, { rotation: 140, duration: 4.4, ease: "none" }, 0)
      .to(cartes, { ...anneau(R * 0.55), scale: 0.7, duration: 0.9, ease: "power3.inOut" }, 2.1)
      .to(cartes, { ...anneau(R * 1.18), scale: 1.08, duration: 1, ease: "power3.inOut" }, 3.1)
      // 2. l'éclat : chaque tirage se redresse par le plus court chemin
      .addLabel("eclat", 4.3)
      .to(roue, { rotation: 0, duration: 1.4, ease: "expo.out" }, "eclat")
      .to(
        cartes,
        {
          x: () => hasard(-vw * 0.46, vw * 0.46),
          y: () => hasard(-vh * 0.44, vh * 0.44),
          scale: () => hasard(0.35, 1.05),
          rotation: () => `${hasard(-6, 6)}_short`,
          duration: 1.4,
          ease: "expo.out",
          stagger: { amount: 0.35, from: "random" },
        },
        "eclat",
      )
      .to(cartes, { y: "-=24", duration: 0.8, ease: "sine.inOut" }, "eclat+=1.8")
      // 3. la colonne
      .addLabel("colonne", "eclat+=2.7")
      .to(
        cartes,
        { x: 0, y: (i) => (i - milieu) * h * 0.82, scale: 0.8, rotation: 0, duration: 1.1, ease: "power3.inOut", stagger: { amount: 0.4, from: "random" } },
        "colonne",
      )
      .to(cartes, { y: `-=${h * 3}`, duration: 1.2, ease: "power2.inOut" }, "colonne+=1.6")
      // 4. un seul tirage
      .addLabel("pile", "colonne+=2.9")
      .set(cartes, { zIndex: (i) => (i === 0 ? n + 1 : i) }, "pile")
      .to(cartes, { x: 0, y: 0, scale: 1.35, duration: 0.9, ease: "power3.inOut", stagger: { amount: 0.25, from: "edges" } }, "pile")
      // 5. l'éventail en tranches
      .addLabel("eventail", "pile+=1.6")
      .to(cartes, { x: (i) => (i - milieu) * w * 0.16, duration: 0.9, ease: "power3.inOut" }, "eventail")
      // 6. la mosaïque
      .addLabel("mosaique", "eventail+=1.2")
      .to(
        cartes,
        {
          x: (i) => (i < cols * rows ? ((i % cols) + 0.5) * cw - vw / 2 : 0),
          y: (i) => (i < cols * rows ? (Math.floor(i / cols) + 0.5) * ch - (rows * ch) / 2 : 0),
          scale: (i) => (i < cols * rows ? cw / w : 0),
          duration: 1.2,
          ease: "power3.inOut",
          stagger: { each: 0.015, from: "center", grid: [rows, cols] },
        },
        "mosaique",
      )
      .to(cartes, { scale: 0, duration: 0.8, ease: "power3.in", stagger: { each: 0.01, from: "edges" } }, "mosaique+=3.2")
      .set(cartes, { x: 0, y: 0, rotation: 0, zIndex: (i) => i });
    tl.current = t;
    return () => {
      t.kill();
    };
  }, [actif, table]);

  if (!actif) return null;
  return (
    <div ref={scene} className={styles.veille} aria-hidden="true">
      <div className={styles.roue} data-roue>
        {IMAGES.map((img, i) => (
          <div key={i} className={styles.carte} data-carte-veille>
            <Image src={img} alt="" fill sizes="320px" loading="eager" className={styles.image} />
          </div>
        ))}
      </div>
    </div>
  );
}
