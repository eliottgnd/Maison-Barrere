import type { StaticImageData } from "next/image";
import jonak from "@/assets/archives/jonak.jpg";
import longchamp from "@/assets/archives/longchamp.jpg";
import busPalladium from "@/assets/archives/bus-palladium.jpg";
import iconicHouse from "@/assets/archives/iconic-house.jpg";
import poissonnerie from "@/assets/archives/poissonnerie-kennedy.jpg";
import maigo from "@/assets/archives/maigo.jpg";
import { grenadeBlanc, matchaTable } from "@/lib/photos";

/* Les collaborations et les pièces de l'atelier, avec leur place sur le
   plateau de 1280 × 832 et leur couleur, tirée de la photo du projet.
   `profondeur` règle la parallaxe : plus elle est grande, plus la carte
   suit la souris. Les textes sont ceux de Juliette. */
export type Archive = {
  slug: string;
  nom: string[];
  image: StaticImageData;
  couleur: string;
  x: number;
  y: number;
  largeur: number;
  profondeur: number;
  texte: string;
  /** Pour qui. Par défaut, le nom du projet ; les pièces de l'atelier
      n'ont pas de client. */
  client?: string;
};

export const ARCHIVES: Archive[] = [
  {
    slug: "jonak",
    nom: ["Jonak"],
    image: jonak,
    couleur: "#948172",
    x: 112,
    y: 223,
    largeur: 137,
    profondeur: 0.6,
    texte:
      "Pour la collection de Noël 2025 de Jonak, j’ai proposé des verres aux silhouettes organiques, évoquant des boules de neige qui fondent. Une interprétation poétique de l’hiver, entre transparence, douceur et délicatesse.",
  },
  {
    slug: "longchamp",
    nom: ["Longchamp"],
    image: longchamp,
    couleur: "#553219",
    x: 255,
    y: 432,
    largeur: 138,
    profondeur: 1,
    texte:
      "À l’occasion d’un dîner de présentation de sa nouvelle collection à la Villa Santa Lucia, à Marseille, Longchamp m’a confié la création de verres sur mesure. Des lignes ondulantes et délicates, pensées pour évoquer le mouvement, la légèreté et la convivialité d’un moment partagé.",
  },
  {
    slug: "maigo",
    nom: ["Maïgo"],
    image: maigo,
    couleur: "#5b3623",
    x: 398,
    y: 150,
    largeur: 138,
    profondeur: 0.45,
    texte:
      "Avec Maïgo, nous avons imaginé une série de bagues comme de petits objets précieux à transmettre. Chaque perle en verre est façonnée à la main, puis sertie par Margaux de laiton plaqué or ou d’argent. Des formes libres, spontanées, qui ne se répètent jamais.",
  },
  {
    slug: "iconic-house",
    nom: ["Iconic House"],
    image: iconicHouse,
    couleur: "#123966",
    x: 541,
    y: 410,
    largeur: 138,
    profondeur: 0.9,
    texte:
      "Pour l’inauguration de la Villa Junot à Paris, j’ai imaginé un champ de fleurs de champagne. Des coupes soufflées à la bouche, sans pied, se dressent comme des tiges fragiles sur un paysage de métal poli. Le verre devient fleur, le champagne devient sève.",
  },
  {
    slug: "bus-palladium",
    nom: ["Bus Palladium"],
    image: busPalladium,
    couleur: "#393431",
    x: 684,
    y: 200,
    largeur: 138,
    profondeur: 0.75,
    texte:
      "Pour le Bus Palladium à Paris, j’ai imaginé une carafe aux courbes généreuses et aux stries marquées, qui captent la lumière et accompagnent le geste du service. Un objet à la fois fonctionnel et sculptural, en dialogue avec l’identité chaleureuse et intemporelle du lieu.",
  },
  {
    slug: "porte-cigarette",
    nom: ["Porte-cigarette"],
    image: matchaTable,
    couleur: "#858b4b",
    x: 827,
    y: 440,
    largeur: 138,
    profondeur: 0.85,
    client: "Création de l’atelier",
    texte:
      "Né d’un problème estival très sérieux : comment tenir un verre et une cigarette tout en flottant sur une bouée dans une piscine ? Un objet volontairement absurde, mais étonnamment pratique.",
  },
  {
    slug: "gambette",
    nom: ["Gambette"],
    image: grenadeBlanc,
    couleur: "#843325",
    x: 970,
    y: 170,
    largeur: 138,
    profondeur: 0.55,
    client: "Création de l’atelier",
    texte:
      "Inspiré des sculptures d’Alberto Giacometti et de l’élégance du corps féminin, Gambette repose sur deux jambes élancées qui soutiennent une délicate coupe en verre. Une silhouette à mi-chemin entre l’objet du quotidien et la sculpture.",
  },
  {
    slug: "poissonnerie-kennedy",
    nom: ["Poissonnerie", "Kennedy"],
    image: poissonnerie,
    couleur: "#d2432f",
    x: 1113,
    y: 420,
    largeur: 138,
    profondeur: 0.7,
    texte: "Une collaboration avec la Poissonnerie Kennedy.",
  },
];

export function archive(slug: string): Archive | undefined {
  return ARCHIVES.find((a) => a.slug === slug);
}
