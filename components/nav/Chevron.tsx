/* La flèche de la puce « Menu » : elle pointe vers le bas, là où le menu
   va descendre, et se retourne quand il est ouvert (voir nav.module.css). */
export default function Chevron({ className }: { className?: string }) {
  return (
    <svg className={className} width="12" height="12" viewBox="0 0 12 12" fill="none" aria-hidden="true">
      <path d="M2.5 4.5 6 8l3.5-3.5" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
