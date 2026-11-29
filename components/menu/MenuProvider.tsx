"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";

/* L'état du menu, partagé par tout le site.

   Le menu est la seule porte entre les pièces : on y entre depuis l'accueil
   (au bout de l'intro) ou depuis la puce « Menu » de chaque page, et on en
   sort en choisissant une pièce. Il vit donc au-dessus des pages, dans la
   mise en page racine, et les pages lisent son état pour savoir quand jouer
   leur entrée : une page qui se monte sous le menu attend qu'il se retire
   pour se poser. */

export type Origine = "page" | "intro";

type Etat = {
  /** Le menu est ouvert (ou en train de s'ouvrir). */
  ouvert: boolean;
  /** D'où il a été ouvert : l'intro de l'accueil ou la puce d'une page. */
  origine: Origine;
  /** La pièce choisie, le temps que la navigation aboutisse. */
  destination: string | null;
  /** Le rectangle de la puce qui a ouvert le menu : il naît d'elle. */
  depuis: DOMRect | null;
  ouvrir: (origine?: Origine, depuis?: DOMRect | null) => void;
  fermer: () => void;
  naviguer: (href: string) => void;
};

const Contexte = createContext<Etat | null>(null);

export function useMenu(): Etat {
  const etat = useContext(Contexte);
  if (!etat) throw new Error("useMenu doit être appelé sous <MenuProvider>.");
  return etat;
}

export default function MenuProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const chemin = usePathname();
  const [ouvert, setOuvert] = useState(false);
  const [origine, setOrigine] = useState<Origine>("page");
  const [destination, setDestination] = useState<string | null>(null);
  const [depuis, setDepuis] = useState<DOMRect | null>(null);
  const cheminRef = useRef(chemin);

  const ouvrir = useCallback((o: Origine = "page", r: DOMRect | null = null) => {
    setOrigine(o);
    setDepuis(r);
    setDestination(null);
    setOuvert(true);
  }, []);

  const fermer = useCallback(() => {
    setOuvert(false);
    setDestination(null);
  }, []);

  /* Choisir une pièce : le menu joue sa sortie (voir Menu.tsx), puis la
     navigation part. Choisir la pièce où l'on est déjà referme simplement. */
  const naviguer = useCallback(
    (href: string) => {
      if (href === cheminRef.current) {
        fermer();
        return;
      }
      setDestination(href);
    },
    [fermer],
  );

  /* La navigation proprement dite, déclenchée par le menu une fois sa
     sortie jouée. Exposée via un événement pour garder l'API simple. */
  useEffect(() => {
    const partir = (e: Event) => {
      const href = (e as CustomEvent<string>).detail;
      router.push(href);
    };
    addEventListener("maison:partir", partir);
    return () => removeEventListener("maison:partir", partir);
  }, [router]);

  /* La nouvelle pièce est montée : le menu se retire et la page joue son
     entrée en même temps. */
  useEffect(() => {
    if (cheminRef.current === chemin) return;
    cheminRef.current = chemin;
    setOuvert(false);
    setDestination(null);
  }, [chemin]);

  const valeur = useMemo(
    () => ({ ouvert, origine, destination, depuis, ouvrir, fermer, naviguer }),
    [ouvert, origine, destination, depuis, ouvrir, fermer, naviguer],
  );

  return <Contexte.Provider value={valeur}>{children}</Contexte.Provider>;
}

/**
 * Joue `entree` une fois, dès que la page est visible — tout de suite si le
 * menu est fermé, sinon au moment où il se retire.
 */
export function useEntree(entree: () => void) {
  const { ouvert } = useMenu();
  const jouee = useRef(false);
  const fn = useRef(entree);

  useEffect(() => {
    fn.current = entree;
  });

  // Remis à zéro au démontage : en développement, React monte deux fois
  // les composants, et l'entrée doit se rejouer sur la seconde timeline.
  useEffect(
    () => () => {
      jouee.current = false;
    },
    [],
  );

  useEffect(() => {
    if (ouvert || jouee.current) return;
    jouee.current = true;
    fn.current();
  }, [ouvert]);
}
