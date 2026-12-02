import { useId } from "react";
import { BARRERE, LOGO_HAUTEUR, LOGO_LARGEUR, MAISON, SIGNATURE } from "@/lib/logo";

/* Le logo pressé dans le papier, à sec, sans encre.

   Les lettres sont un peu plus sombres que la feuille (le fond du creux).
   Une ombre douce longe leur bord haut et gauche, là où la paroi du creux
   cache la lumière ; un liseré blanc borde leur bas et leur droite, là où
   le papier remonte et la prend.

   Les effets sont réglés en pixels à l'écran : `largeur` est la largeur à
   laquelle le logo est affiché, pour les convertir dans son repère. */
export default function LogoEmbosse({
  className,
  largeur,
  fond,
  label = "Maison Barrere, Tableware & Furniture",
}: {
  className?: string;
  /** Largeur affichée, en pixels (approximative). */
  largeur: number;
  /** Le fond du creux : la couleur du papier, un rien plus sombre. */
  fond: string;
  label?: string;
}) {
  const id = useId().replace(/:/g, "");
  const k = LOGO_LARGEUR / largeur; // unités du repère par pixel
  const o = 1.25 * k;
  const b = 1 * k;
  return (
    <svg className={className} viewBox={`0 0 ${LOGO_LARGEUR} ${LOGO_HAUTEUR}`} role="img" aria-label={label}>
      <defs>
        <filter id={id} x="-3%" y="-10%" width="106%" height="125%" colorInterpolationFilters="sRGB">
          <feFlood floodColor={fond} />
          <feComposite in2="SourceAlpha" operator="in" result="corps" />
          <feOffset in="SourceAlpha" dx={o} dy={o * 1.2} />
          <feGaussianBlur stdDeviation={b} />
          <feComposite in="SourceAlpha" operator="out" result="zoneOmbre" />
          <feFlood floodColor="#3c2d19" floodOpacity={0.28} />
          <feComposite in2="zoneOmbre" operator="in" result="ombre" />
          <feOffset in="SourceAlpha" dx={o * 0.6} dy={o * 0.8} result="decale" />
          <feComposite in="decale" in2="SourceAlpha" operator="out" />
          <feGaussianBlur stdDeviation={b * 0.4} result="bord" />
          <feFlood floodColor="#ffffff" floodOpacity={0.95} />
          <feComposite in2="bord" operator="in" result="lumiere" />
          <feMerge>
            <feMergeNode in="corps" />
            <feMergeNode in="ombre" />
            <feMergeNode in="lumiere" />
          </feMerge>
        </filter>
      </defs>
      <g filter={`url(#${id})`}>
        <path d={MAISON} />
        <path d={BARRERE} />
        <path d={SIGNATURE} />
      </g>
    </svg>
  );
}
