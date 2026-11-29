import type { StaticImageData } from "next/image";
import jonak from "@/assets/archives/jonak.jpg";
import longchamp from "@/assets/archives/longchamp.jpg";
import busPalladium from "@/assets/archives/bus-palladium.jpg";
import iconicHouse from "@/assets/archives/iconic-house.jpg";
import poissonnerie from "@/assets/archives/poissonnerie-kennedy.jpg";
import exemple from "@/assets/archives/exemple.jpg";

/* Les collaborations, avec leur place sur le plateau de 1280 × 832 et leur
   couleur, tirée de la photo du projet (la teinte la plus présente et la
   plus vive). `profondeur` règle la parallaxe : plus
   elle est grande, plus la carte suit la souris. */
export type Archive = {
  slug: string;
  nom: string[];
  image: StaticImageData;
  couleur: string;
  x: number;
  y: number;
  largeur: number;
  profondeur: number;
  /** Le texte de la page projet. À compléter par l'atelier : la maquette
      ne donne que le nom, l'image et la couleur de chaque collaboration. */
  texte: string;
};

export const ARCHIVES: Archive[] = [
  {
    slug: "jonak",
    nom: ["Jonak"],
    image: jonak,
    couleur: "#948172",
    x: 178,
    y: 223,
    largeur: 137,
    profondeur: 0.6,
    texte: "Une collaboration avec Jonak. Le texte de ce projet reste à écrire : les pièces, le lieu, l’histoire de la rencontre.",
  },
  {
    slug: "longchamp",
    nom: ["Longchamp"],
    image: longchamp,
    couleur: "#553219",
    x: 335,
    y: 427,
    largeur: 138,
    profondeur: 1,
    texte: "Une collaboration avec Longchamp. Le texte de ce projet reste à écrire : les pièces, le lieu, l’histoire de la rencontre.",
  },
  {
    slug: "bus-palladium",
    nom: ["Bus Palladium"],
    image: busPalladium,
    couleur: "#393431",
    x: 493,
    y: 223,
    largeur: 138,
    profondeur: 0.75,
    texte: "Une collaboration avec le Bus Palladium. Le texte de ce projet reste à écrire : les pièces, le lieu, l’histoire de la rencontre.",
  },
  {
    slug: "iconic-house",
    nom: ["Iconic House"],
    image: iconicHouse,
    couleur: "#123966",
    x: 650,
    y: 427,
    largeur: 138,
    profondeur: 0.9,
    texte: "Une collaboration avec Iconic House. Le texte de ce projet reste à écrire : les pièces, le lieu, l’histoire de la rencontre.",
  },
  {
    slug: "poissonnerie-kennedy",
    nom: ["Poissonnerie", "Kennedy"],
    image: poissonnerie,
    couleur: "#d2432f",
    x: 966,
    y: 223,
    largeur: 138,
    profondeur: 0.7,
    texte: "Une collaboration avec la Poissonnerie Kennedy. Le texte de ce projet reste à écrire : les pièces, le lieu, l’histoire de la rencontre.",
  },
  {
    slug: "exemple",
    nom: ["Exemple"],
    image: exemple,
    couleur: "#3f2b1f",
    x: 1123,
    y: 20,
    largeur: 138,
    profondeur: 0.45,
    texte: "Un emplacement pour une prochaine collaboration.",
  },
];

export function archive(slug: string): Archive | undefined {
  return ARCHIVES.find((a) => a.slug === slug);
}
