# Maison Barrere

Site de Maison Barrere, verre, vaisselle sur mesure et mobilier en bois.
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
| `/archives/[slug]` | page projet (hors maquette)           |
| `/a-propos`        | A Propos, A Propos Survol             |
| `/ou-nous-trouver` | Où nous trouver                       |
| `/contact`         | Contact, Contact Ouvert               |

Le menu n'est pas une route : il vit dans la mise en page racine et s'ouvre
par-dessus l'accueil (au bout de l'intro) ou depuis la puce « Menu » de
chaque page.

## Organisation

- `components/`, un dossier par écran, avec sa feuille CSS Module.
- `components/scene/Scene.tsx`, le plateau de 1280 × 832 de la maquette,
  mis à l'échelle de l'écran (archives, manifeste, intro).
- `components/menu/MenuProvider.tsx`, l'état du menu et `useEntree`, qui
  fait attendre l'entrée d'une page tant que le menu la couvre.
- `lib/gsap.ts`, l'enregistrement des greffons GSAP (SplitText, Draggable,
  Inertia, CustomEase) et les courbes `pose` et `bascule`.
- `assets/`, les images exportées de Figma.

## Carte « Où nous trouver »

La carte imprimée de la maquette se déplie, puis laisse place à une carte
interactive :

- avec `NEXT_PUBLIC_MAPKIT_TOKEN` (jeton MapKit JS créé dans un compte Apple
  Developer, domaine autorisé : celui du site), c'est Apple Plans ;
- sans jeton, MapLibre et les tuiles libres d'OpenFreeMap, sans clé.

Le lien « Itinéraire » des repères ouvre Plans sur les appareils Apple et
Google Maps ailleurs. Si la carte interactive ne peut pas se charger, la
carte imprimée reste affichée.

## Textes à compléter

Les pages projets (`components/archives/donnees.ts`, champ `texte`) ont un
texte provisoire : la maquette ne donne que le nom, l'image et la couleur de
chaque collaboration.

## Formulaire de contact

`/api/contact` envoie les messages à Juliette (barrerejuliette@gmail.com,
modifiable par `CONTACT_TO`).

- Sans configuration, l'envoi passe par [FormSubmit](https://formsubmit.co),
  sans compte ni clé. Au premier message, FormSubmit écrit à la boîte
  destinataire pour faire confirmer l'adresse : cliquer sur son lien une
  fois, puis les messages arrivent directement.
- Avec `RESEND_API_KEY`, l'envoi passe par [Resend](https://resend.com), depuis
  `contact@maisonbarrere.fr`. Le domaine `maisonbarrere.fr` doit être vérifié
  dans Resend (onglet Domains, entrées DNS à ajouter chez l'hébergeur du
  domaine). `CONTACT_FROM` permet de changer l'expéditeur.

En cas d'échec, le formulaire affiche un message qui renvoie vers Instagram.
