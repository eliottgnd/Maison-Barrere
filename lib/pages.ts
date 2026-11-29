/* Les quatre pièces de la maison, dans l'ordre du menu. */
export const PAGES = [
  { href: "/archives", titre: "Archives", info: "Six collaborations" },
  { href: "/a-propos", titre: "A propos", info: "Le manifeste" },
  { href: "/ou-nous-trouver", titre: "Où nous trouver", info: "Marseille · Barcelone" },
  { href: "/contact", titre: "Contact", info: "Écrire à l’atelier" },
] as const;

export type Page = (typeof PAGES)[number];
