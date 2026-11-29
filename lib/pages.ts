/* Les quatre pièces de la maison, dans l'ordre du menu. */
export const PAGES = [
  { href: "/archives", titre: "Archives" },
  { href: "/a-propos", titre: "A propos" },
  { href: "/ou-nous-trouver", titre: "Où nous trouver" },
  { href: "/contact", titre: "Contact" },
] as const;

export type Page = (typeof PAGES)[number];
