/* La flèche « ↗ » des cartes du menu, à la place du symbole SF
   `arrow.up.forward` de la maquette, qui ne peut pas être servi sur le web. */
export default function Fleche() {
  return (
    <svg width="17" height="20" viewBox="0 0 17 20" fill="none" aria-hidden="true">
      <path
        d="M4 15.5 13 6.5M6 6h7.5v7.5"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
