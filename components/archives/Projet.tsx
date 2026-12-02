"use client";

import { useLayoutEffect, useRef } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { gsap, SplitText, mouvementReduit, survolPossible } from "@/lib/gsap";
import { decoller, enVol } from "@/lib/transition";
import { useEntree } from "@/components/menu/MenuProvider";
import Nav from "@/components/nav/Nav";
import { ARCHIVES } from "./donnees";
import styles from "./projet.module.css";

/* La page d'un projet.

   Le tirage cliqué dans les archives arrive en vol et se pose sur un aplat
   de la couleur du projet, la pastille de la maquette, devenue papier de
   fond. Le nom se lit lettre à lettre, la fiche ligne à ligne. En bas, le
   projet précédent et le suivant, en plaques de verre ; les choisir rejoue
   le même vol. Le tirage penche un peu vers la souris, comme tenu en main. */
/* Le titre s'anime lettre par lettre : chaque mot devient un bloc qui ne
   se coupe plus (même au trait d'union de « Porte-cigarette »). On règle
   donc la taille pour que le mot le plus long tienne dans la colonne. */
function ajusterTitre(racine: HTMLElement | null) {
  const h = racine?.querySelector<HTMLElement>("[data-titre]");
  const c = document.createElement("canvas").getContext("2d");
  if (!h || !c) return;
  h.style.removeProperty("font-size");
  const cs = getComputedStyle(h);
  const taille = parseFloat(cs.fontSize);
  c.font = `${cs.fontWeight} ${taille}px ${cs.fontFamily}`;
  const espace = parseFloat(cs.letterSpacing) || 0;
  const plusLong = Math.max(...(h.textContent ?? "").trim().split(/\s+/).map((m) => c.measureText(m).width + espace * m.length));
  const place = h.clientWidth;
  if (plusLong > place) h.style.fontSize = `${Math.floor(taille * (place / plusLong) * 0.97)}px`;
}


export default function Projet({ slug }: { slug: string }) {
  const index = ARCHIVES.findIndex((a) => a.slug === slug);
  const a = ARCHIVES[index];
  const precedent = ARCHIVES[(index - 1 + ARCHIVES.length) % ARCHIVES.length];
  const suivant = ARCHIVES[(index + 1) % ARCHIVES.length];
  const nom = a.nom.join(" ");
  const numero = String(index + 1).padStart(2, "0");

  const router = useRouter();
  const racine = useRef<HTMLElement>(null);
  const tirage = useRef<HTMLDivElement>(null);
  const entree = useRef<gsap.core.Timeline | null>(null);
  const parti = useRef(false);

  useLayoutEffect(() => {
    const h = racine.current?.querySelector<HTMLElement>("[data-titre]");
    if (!h) return;
    const ro = new ResizeObserver(() => ajusterTitre(racine.current));
    ro.observe(h.parentElement ?? h);
    return () => ro.disconnect();
  });

  useLayoutEffect(() => {
    const ctx = gsap.context(() => {
      ajusterTitre(racine.current);
      const titre = SplitText.create("[data-titre]", { type: "words,chars", mask: "chars", charsClass: "lettre" });
      const vol = enVol();
      const t = gsap.timeline({ paused: true });

      if (vol && tirage.current) {
        /* L'image arrive des archives : la copie vole jusqu'au tirage. */
        const r = tirage.current.getBoundingClientRect();
        gsap.set(tirage.current, { autoAlpha: 0 });
        t.to(vol, {
          left: r.left,
          top: r.top,
          width: r.width,
          height: r.height,
          duration: 1.15,
          ease: "bascule",
        })
          .set(tirage.current, { autoAlpha: 1 })
          .add(() => vol.remove());
      } else {
        t.fromTo(
          tirage.current,
          { autoAlpha: 1, clipPath: "inset(100% 0% 0% 0%)" },
          { autoAlpha: 1, clipPath: "inset(0% 0% 0% 0%)", duration: 1.2, ease: "bascule" },
        ).fromTo(tirage.current?.querySelector("img") ?? [], { scale: 1.25 }, { scale: 1, duration: 1.8, ease: "pose" }, 0);
      }

      t.fromTo(
        "[data-aplat]",
        { scaleY: 0, transformOrigin: "50% 100%" },
        { scaleY: 1, duration: 1.1, ease: "bascule" },
        0.35,
      )
        .from(titre.chars, { yPercent: 135, duration: 1.1, ease: "pose", stagger: 0.03 }, 0.45)
        .from("[data-ligne]", { autoAlpha: 0, y: 14, duration: 0.9, ease: "pose", stagger: 0.07 }, 0.65)
        .from("[data-suite]", { autoAlpha: 0, y: 24, duration: 1, ease: "pose", stagger: 0.1 }, 0.95);
      entree.current = t;
    }, racine);
    const el = tirage.current;
    return () => {
      ctx.revert();
      // La copie en vol n'est retirée que si la page part vraiment : en
      // développement, React démonte et remonte aussitôt le même DOM.
      setTimeout(() => {
        if (!el || !document.contains(el)) enVol()?.remove();
      }, 0);
    };
  }, []);

  useEntree(() => {
    if (mouvementReduit()) {
      entree.current?.progress(1);
      enVol()?.remove();
    } else entree.current?.play(0);
  });

  /* Le tirage penche vers la souris. */
  useLayoutEffect(() => {
    if (!survolPossible() || mouvementReduit()) return;
    const el = tirage.current?.parentElement;
    if (!el) return;
    const rx = gsap.quickTo(el, "rotationX", { duration: 1.2, ease: "power3.out" });
    const ry = gsap.quickTo(el, "rotationY", { duration: 1.2, ease: "power3.out" });
    const bouger = (e: PointerEvent) => {
      ry((e.clientX / innerWidth - 0.5) * 8);
      rx(-(e.clientY / innerHeight - 0.5) * 6);
    };
    addEventListener("pointermove", bouger);
    return () => removeEventListener("pointermove", bouger);
  }, []);

  /* Aller au projet voisin : sa vignette s'envole, la page s'efface. */
  const voisin = (lien: HTMLAnchorElement) => {
    if (parti.current) return;
    parti.current = true;
    const href = lien.getAttribute("href")!;
    router.prefetch(href);
    const vignette = lien.querySelector<HTMLElement>("[data-vignette]");
    if (!vignette || mouvementReduit()) {
      router.push(href);
      return;
    }
    decoller(vignette, 3);
    gsap
      .timeline({ onComplete: () => router.push(href) })
      .set(vignette, { autoAlpha: 0 })
      .to(["[data-aplat]", tirage.current], { autoAlpha: 0, y: -20, duration: 0.45, ease: "power2.in" }, 0)
      .to(["[data-titre]", "[data-ligne]", "[data-suite]"], { autoAlpha: 0, y: -12, duration: 0.4, ease: "power2.in", stagger: 0.02 }, 0);
  };

  return (
    <main ref={racine} className={styles.projet} style={{ "--couleur": a.couleur } as React.CSSProperties}>
      <Nav
        fil={[
          { titre: "Archives", href: "/archives" },
          { titre: nom },
        ]}
      />

      <section className={styles.corps}>
        <div className={styles.cadre}>
          <div className={styles.aplat} data-aplat aria-hidden="true" />
          <div
            ref={tirage}
            className={styles.tirage}
            style={{ aspectRatio: `${a.image.width} / ${a.image.height}` }}
            data-entree
          >
            <Image src={a.image} alt={nom} fill sizes="(max-width: 767px) 100vw, 45vw" quality={90} preload className={styles.image} />
          </div>
        </div>

        <div className={styles.texte}>
          <p className={styles.surtitre} data-ligne>
            {numero} · Archives
          </p>
          <h1 className={styles.titre} data-titre>
            {nom}
          </h1>
          <p className={styles.couleur} data-ligne>
            <span className={styles.pastille} aria-hidden="true" />
            <span>{a.couleur.toUpperCase()}</span>
          </p>
          <p className={styles.description} data-ligne>
            {a.texte}
          </p>
          <dl className={styles.fiche}>
            <div data-ligne>
              <dt>{a.client ? "Projet" : "Client"}</dt>
              <dd>{a.client ?? nom}</dd>
            </div>
            <div data-ligne>
              <dt>Ateliers</dt>
              <dd>Marseille · Barcelone</dd>
            </div>
            <div data-ligne>
              <dt>Un projet ?</dt>
              <dd>
                <Link href="/contact" className={styles.lien}>
                  Écrire à l’atelier
                </Link>
              </dd>
            </div>
          </dl>
        </div>
      </section>

      <nav className={styles.suite} aria-label="Autres projets">
        {[
          { p: precedent, sens: "Précédent" },
          { p: suivant, sens: "Suivant" },
        ].map(({ p, sens }) => (
          <a
            key={sens}
            href={`/archives/${p.slug}`}
            className={`${styles.voisin} verre`}
            data-teinte="fume"
            data-suite
            onClick={(e) => {
              e.preventDefault();
              voisin(e.currentTarget);
            }}
          >
            <span className={styles.vignette} data-vignette>
              <Image src={p.image} alt="" fill sizes="80px" className={styles.image} />
            </span>
            <span className={styles.voisinTexte}>
              <span className={styles.sens}>{sens === "Précédent" ? "← Précédent" : "Suivant →"}</span>
              <span className={styles.voisinNom}>
                <span className={styles.pastillePetite} style={{ background: p.couleur }} aria-hidden="true" />
                {p.nom.join(" ")}
              </span>
            </span>
          </a>
        ))}
      </nav>
    </main>
  );
}
