"use client";

import { useEffect, useRef } from "react";
import "maplibre-gl/dist/maplibre-gl.css";
import repere from "@/assets/carte/repere.svg";
import styles from "./vivante.module.css";

/* La carte vivante, qui prend le relais de la carte imprimée une fois
   celle-ci dépliée.

   Deux fournisseurs :
   - Apple Plans (MapKit JS) quand un jeton est fourni dans
     NEXT_PUBLIC_MAPKIT_TOKEN (il se crée dans un compte Apple Developer) ;
   - sinon MapLibre et les tuiles libres d'OpenFreeMap, sans clé, recolorées
     pour rappeler la carte de la maquette (eau bleu ciel, terres vert pâle).

   Les repères ouvrent une petite fiche avec un lien d'itinéraire : vers
   Plans sur un appareil Apple, vers Google Maps ailleurs. */

export type Lieu = {
  /** Le nom affiché : un lieu (Bar Brutal) ou une ville (Marseille). */
  nom: string;
  /** La ligne sous le nom : l'adresse, ou « Atelier ». */
  sous: string;
  lat: number;
  lng: number;
  /** Ce qu'on demande au service de plans pour l'itinéraire. */
  requete: string;
  /** Le zoom quand on va vers ce lieu. */
  zoom: number;
  /** Le compte Instagram du lieu, s'il en a un. */
  instagram?: string;
};

export type Poignee = {
  aller: (l: Lieu | null) => void;
  /** Referme la fiche ouverte, s'il y en a une. */
  fermer: () => void;
  redimensionner: () => void;
  recadrer: () => void;
  detruire: () => void;
};

/* Le cadrage de la carte imprimée de la maquette, pour que la carte
   vivante la remplace sans que rien ne bouge. Mesuré sur l'image : dans le
   cadre de 925 × 386, Marseille est à (596,1 ; 250,5) et Barcelone à
   (517,2 ; 314,3), soit 24,68 px par degré de longitude. */
const IMPRIMEE = {
  largeur: 925,
  hauteur: 386,
  pxParDegre: 24.68,
  repere: { lng: 5.3698, lat: 43.2965, x: 596.1, y: 250.5 },
  centre: [-0.04, 44.8] as [number, number],
  span: { lat: 11.05, lng: 37.48 },
};

function surApple(): boolean {
  return /Mac|iPhone|iPad|iPod/.test(navigator.userAgent);
}

export function itineraire(l: Lieu): string {
  const q = encodeURIComponent(l.requete);
  return surApple()
    ? `https://maps.apple.com/?daddr=${q}&ll=${l.lat},${l.lng}`
    : `https://www.google.com/maps/dir/?api=1&destination=${q}`;
}

function fiche(l: Lieu): string {
  const plan = surApple() ? "Plans" : "Google Maps";
  const insta = l.instagram ? `<a href="${l.instagram}" target="_blank" rel="noreferrer">Instagram ↗</a>` : "";
  return `<div class="${styles.fiche}"><strong>${l.nom}</strong><span>${l.sous}</span><a href="${itineraire(
    l,
  )}" target="_blank" rel="noreferrer">Ouvrir dans ${plan} ↗</a>${insta}</div>`;
}

/* --- MapLibre + OpenFreeMap ------------------------------------------- */

async function avecMapLibre(el: HTMLElement, lieux: Lieu[]): Promise<Poignee> {
  const { default: maplibregl } = await import("maplibre-gl");
  const carte = new maplibregl.Map({
    container: el,
    style: "https://tiles.openfreemap.org/styles/liberty",
    center: IMPRIMEE.centre,
    zoom: 4,
    attributionControl: { compact: true },
    dragRotate: false,
    pitchWithRotate: false,
    renderWorldCopies: false,
  });
  carte.touchZoomRotate.disableRotation();

  await new Promise<void>((ok, ko) => {
    carte.once("load", () => ok());
    carte.once("error", (e) => ko(e.error));
  });

  /* Le cadrage de la carte imprimée : même échelle, Marseille au même
     pixel. Recalculé quand le cadre change de taille. */
  let vue = { center: carte.getCenter(), zoom: carte.getZoom() };
  const cadrer = () => {
    const w = el.clientWidth;
    const h = el.clientHeight;
    const s = w / IMPRIMEE.largeur;
    const zoom = Math.log2((IMPRIMEE.pxParDegre * s * 360) / 512);
    carte.jumpTo({ zoom, center: IMPRIMEE.centre });
    const r = IMPRIMEE.repere;
    const p = carte.project([r.lng, r.lat]);
    const cible = { x: r.x * s, y: r.y * s + (h - IMPRIMEE.hauteur * s) / 2 };
    const center = carte.unproject([w / 2 + (p.x - cible.x), h / 2 + (p.y - cible.y)]);
    carte.jumpTo({ center, zoom });
    vue = { center, zoom };
  };
  cadrer();

  // La carte suit la taille de son cadre (agrandissement au téléphone,
  // fenêtre redimensionnée) : sinon le dessin et les repères se décalent.
  const ro = new ResizeObserver(() => carte.resize());
  ro.observe(el);

  /* Les couleurs de la carte de la maquette. */
  const peindre = (id: string, prop: string, valeur: string) => {
    if (carte.getLayer(id)) carte.setPaintProperty(id, prop, valeur);
  };
  peindre("background", "background-color", "#f6f4ee");
  peindre("water", "fill-color", "#8fd6f4");
  for (const id of ["waterway_river", "waterway_other"]) peindre(id, "line-color", "#8fd6f4");
  peindre("landcover_grass", "fill-color", "#d9ebc6");
  peindre("landcover_wood", "fill-color", "#cbe4b6");
  peindre("park", "fill-color", "#d2e8bd");

  /* Une carte dessinée, à la manière d'Apple Plans : pas de relief ombré
     (qui fait photo satellite), pas de routes ni de voies ferrées, pas de
     points d'intérêt, seulement les terres, l'eau, les frontières et les
     noms. */
  const masquees = new Set(["transportation", "transportation_name", "aeroway", "poi", "aerodrome_label", "mountain_peak"]);
  for (const couche of carte.getStyle().layers) {
    const source = (couche as { "source-layer"?: string })["source-layer"];
    if (couche.id === "natural_earth" || couche.id === "waterway_tunnel" || couche.type === "fill-extrusion" || (source && masquees.has(source))) {
      carte.setLayoutProperty(couche.id, "visibility", "none");
    }
    // Les bâtiments à plat et clairs : les rues se lisent dans les blancs.
    if (source === "building" && couche.type === "fill") {
      carte.setPaintProperty(couche.id, "fill-color", "#e9e5dc");
      carte.setPaintProperty(couche.id, "fill-outline-color", "#ded9ce");
      carte.setPaintProperty(couche.id, "fill-opacity", 1);
    }
  }

  /* Les noms en français quand OpenStreetMap les connaît. */
  for (const couche of carte.getStyle().layers) {
    if (couche.type === "symbol" && carte.getLayoutProperty(couche.id, "text-field")) {
      carte.setLayoutProperty(couche.id, "text-field", [
        "coalesce",
        ["get", "name:fr"],
        ["get", "name:latin"],
        ["get", "name"],
      ]);
    }
  }

  // Les crédits restent repliés derrière leur « i ».
  el.querySelector(".maplibregl-compact-show")?.classList.remove("maplibregl-compact-show");

  const bulles: maplibregl.Popup[] = [];
  const fermer = () => bulles.forEach((b) => b.isOpen() && b.remove());
  for (const l of lieux) {
    const point = document.createElement("button");
    point.type = "button";
    point.className = styles.repere;
    point.setAttribute("aria-label", `${l.nom}, ${l.sous}`);
    point.innerHTML = `<span class="${styles.pouls}"></span><img src="${repere.src}" width="114" height="114" alt="">`;
    const bulle = new maplibregl.Popup({ offset: 22, closeButton: false, className: styles.bulle, maxWidth: "240px" }).setHTML(
      fiche(l),
    );
    bulles.push(bulle);
    new maplibregl.Marker({ element: point }).setLngLat([l.lng, l.lat]).setPopup(bulle).addTo(carte);
  }

  return {
    // Changer de vue referme la fiche ouverte : elle ne suit pas le voyage.
    aller: (l) => {
      fermer();
      if (l) carte.flyTo({ center: [l.lng, l.lat], zoom: l.zoom, duration: 2600, essential: true });
      else carte.flyTo({ ...vue, duration: 2200, essential: true });
    },
    fermer,
    redimensionner: () => carte.resize(),
    recadrer: () => {
      carte.resize();
      cadrer();
    },
    detruire: () => {
      ro.disconnect();
      carte.remove();
    },
  };
}

/* --- Apple Plans (MapKit JS) ------------------------------------------ */

/* MapKit JS n'a pas de types publiés : on décrit le peu qu'on en utilise. */
type MapKit = {
  Map: new (el: HTMLElement, o: object) => {
    addAnnotations: (a: unknown[]) => void;
    selectedAnnotation: unknown;
    setRegionAnimated: (r: unknown, animer?: boolean) => void;
    destroy: () => void;
  };
  Coordinate: new (lat: number, lng: number) => unknown;
  CoordinateSpan: new (lat: number, lng: number) => unknown;
  CoordinateRegion: new (c: unknown, s: unknown) => unknown;
  MarkerAnnotation: new (c: unknown, o: object) => unknown;
  FeatureVisibility: { Hidden: string };
  PointOfInterestFilter: { excludingAllCategories: unknown };
};

function chargerMapKit(jeton: string): Promise<MapKit> {
  const w = window as unknown as { mapkit?: MapKit; maisonMapKit?: () => void };
  if (w.mapkit) return Promise.resolve(w.mapkit);
  return new Promise((ok, ko) => {
    w.maisonMapKit = () => ok(w.mapkit!);
    const s = document.createElement("script");
    s.src = "https://cdn.apple-mapkit.com/mk/5.x.x/mapkit.core.js";
    s.crossOrigin = "anonymous";
    s.async = true;
    s.dataset.callback = "maisonMapKit";
    s.dataset.libraries = "map,annotations";
    s.dataset.initialToken = jeton;
    s.onerror = ko;
    document.head.appendChild(s);
  });
}

async function avecMapKit(el: HTMLElement, lieux: Lieu[], jeton: string): Promise<Poignee> {
  const mk = await chargerMapKit(jeton);
  const region = (lat: number, lng: number, dlat: number, dlng: number) =>
    new mk.CoordinateRegion(new mk.Coordinate(lat, lng), new mk.CoordinateSpan(dlat, dlng));
  const ensemble = region(IMPRIMEE.centre[1], IMPRIMEE.centre[0], IMPRIMEE.span.lat, IMPRIMEE.span.lng);
  // Plan dessiné (mapType standard, jamais satellite), sans points d'intérêt.
  // MapKit ne permet pas de masquer les routes : elles restent, discrètes.
  const carte = new mk.Map(el, {
    region: ensemble,
    mapType: "standard",
    pointOfInterestFilter: mk.PointOfInterestFilter.excludingAllCategories,
    showsCompass: mk.FeatureVisibility.Hidden,
    showsMapTypeControl: false,
    showsZoomControl: false,
    isRotationEnabled: false,
  });
  carte.addAnnotations(
    lieux.map(
      (l) =>
        new mk.MarkerAnnotation(new mk.Coordinate(l.lat, l.lng), {
          title: l.nom,
          subtitle: l.sous,
          color: "#0088ff",
          glyphText: "",
        }),
    ),
  );
  return {
    aller: (l) => {
      carte.selectedAnnotation = null;
      const d = l ? 360 / 2 ** l.zoom : 0;
      carte.setRegionAnimated(l ? region(l.lat, l.lng, d * 0.6, d) : ensemble, true);
    },
    fermer: () => {
      carte.selectedAnnotation = null;
    },
    redimensionner: () => {},
    recadrer: () => {},
    detruire: () => carte.destroy(),
  };
}

/* --- Le composant ----------------------------------------------------- */

export default function CarteVivante({
  lieux,
  onPrete,
  poignee,
}: {
  lieux: Lieu[];
  onPrete: () => void;
  poignee: React.RefObject<Poignee | null>;
}) {
  const el = useRef<HTMLDivElement>(null);
  const pretRef = useRef(onPrete);
  useEffect(() => {
    pretRef.current = onPrete;
  });

  useEffect(() => {
    const conteneur = el.current;
    if (!conteneur) return;
    let annule = false;
    const jeton = process.env.NEXT_PUBLIC_MAPKIT_TOKEN;
    const monter = jeton ? avecMapKit(conteneur, lieux, jeton) : avecMapLibre(conteneur, lieux);
    monter
      .then((p) => {
        if (annule) return p.detruire();
        poignee.current = p;
        pretRef.current();
      })
      // Pas de réseau, pas de WebGL, jeton refusé : la carte imprimée reste.
      .catch((e) => console.warn("[carte] carte vivante indisponible :", e));
    return () => {
      annule = true;
      poignee.current?.detruire();
      poignee.current = null;
    };
  }, [lieux, poignee]);

  return <div ref={el} className={styles.carte} />;
}
