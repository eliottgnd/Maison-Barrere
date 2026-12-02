"use client";

import { useLayoutEffect, useRef } from "react";
import { gsap, mouvementReduit } from "@/lib/gsap";
import { useEntree } from "@/components/menu/MenuProvider";
import styles from "./credit.module.css";

/* « Designé par ashenstar.fr », dans le coin bas de la page, du même gris
   et de la même taille que les pieds de l'accueil et du contact. Il entre
   avec la page. `toujours` le garde dans le coin au téléphone ; sinon il
   reprend sa place à la fin de la page. */
export default function Credit({ toujours = false }: { toujours?: boolean }) {
  const lien = useRef<HTMLAnchorElement>(null);

  useLayoutEffect(() => {
    gsap.set(lien.current, { autoAlpha: 0, y: 8 });
  }, []);

  useEntree(() => {
    if (mouvementReduit()) gsap.set(lien.current, { autoAlpha: 1, y: 0 });
    else gsap.to(lien.current, { autoAlpha: 1, y: 0, duration: 0.9, ease: "pose", delay: 0.8 });
  });

  return (
    <a
      ref={lien}
      className={styles.credit}
      data-toujours={toujours || undefined}
      href="https://ashenstar.fr"
      target="_blank"
      rel="noreferrer"
    >
      Designé par ashenstar.fr
    </a>
  );
}
