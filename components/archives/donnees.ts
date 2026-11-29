import type { StaticImageData } from "next/image";
import jonak from "@/assets/archives/jonak.jpg";
import longchamp from "@/assets/archives/longchamp.jpg";
import busPalladium from "@/assets/archives/bus-palladium.jpg";
import iconicHouse from "@/assets/archives/iconic-house.jpg";
import poissonnerie from "@/assets/archives/poissonnerie-kennedy.jpg";
import exemple from "@/assets/archives/exemple.jpg";

/* Les collaborations, avec leur place sur le plateau de 1280 × 832 et la
   pastille de couleur de la maquette. `profondeur` règle la parallaxe : plus
   elle est grande, plus la carte suit la souris. */
export type Archive = {
  nom: string[];
  image: StaticImageData;
  couleur: string;
  x: number;
  y: number;
  largeur: number;
  profondeur: number;
};

export const ARCHIVES: Archive[] = [
  { nom: ["Jonak"], image: jonak, couleur: "#d385b6", x: 178, y: 223, largeur: 137, profondeur: 0.6 },
  { nom: ["Longchamp"], image: longchamp, couleur: "#dcd8d3", x: 335, y: 427, largeur: 138, profondeur: 1 },
  { nom: ["Bus Palladium"], image: busPalladium, couleur: "#995533", x: 493, y: 223, largeur: 138, profondeur: 0.75 },
  { nom: ["Iconic House"], image: iconicHouse, couleur: "#124a82", x: 650, y: 427, largeur: 138, profondeur: 0.9 },
  {
    nom: ["Poissonnerie", "Kennedy"],
    image: poissonnerie,
    couleur: "#c81734",
    x: 966,
    y: 223,
    largeur: 138,
    profondeur: 0.7,
  },
  { nom: ["Exemple"], image: exemple, couleur: "#780011", x: 1123, y: 20, largeur: 138, profondeur: 0.45 },
];
