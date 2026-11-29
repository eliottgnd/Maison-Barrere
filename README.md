# Maison Barrere

Site de Maison Barrere — verre, vaisselle sur mesure et mobilier en bois.
Next.js 16 (App Router) et GSAP, d'après la maquette Figma « MaisonBarrere ».

## Démarrer

```bash
npm install
npm run dev
```

## Pages

| Route              | Écran Figma                          |
| ------------------ | ------------------------------------ |
| `/`                | home, home survol ×2, Menu Anim 1 & 2 |
| menu (superposé)   | Menu                                  |
| `/archives`        | Archives                              |
| `/a-propos`        | A Propos, A Propos Survol             |
| `/ou-nous-trouver` | Où nous trouver                       |
| `/contact`         | Contact, Contact Ouvert               |

Le menu n'est pas une route : il vit dans la mise en page racine et s'ouvre
par-dessus l'accueil (au bout de l'intro) ou depuis la puce « Menu » de
chaque page.

## Organisation

- `components/` — un dossier par écran, avec sa feuille CSS Module.
- `components/scene/Scene.tsx` — le plateau de 1280 × 832 de la maquette,
  mis à l'échelle de l'écran (archives, manifeste, intro).
- `components/menu/MenuProvider.tsx` — l'état du menu et `useEntree`, qui
  fait attendre l'entrée d'une page tant que le menu la couvre.
- `lib/gsap.ts` — l'enregistrement des greffons GSAP (SplitText, Draggable,
  Inertia, CustomEase) et les courbes `pose` et `bascule`.
- `assets/` — les images exportées de Figma.

## Formulaire de contact

`/api/contact` envoie le message par [Resend](https://resend.com). Copier
`.env.example` en `.env.local` et renseigner `RESEND_API_KEY` et
`CONTACT_TO`. Sans ces variables, le formulaire affiche un message d'échec
qui renvoie vers Instagram.
