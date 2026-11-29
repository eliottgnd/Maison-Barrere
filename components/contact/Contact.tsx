"use client";

import { useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import Image from "next/image";
import { gsap, mouvementReduit } from "@/lib/gsap";
import { useEntree } from "@/components/menu/MenuProvider";
import Nav from "@/components/nav/Nav";
import fond from "@/assets/contact/fond.jpg";
import trait from "@/assets/contact/trait.svg";
import Chevron from "@/components/nav/Chevron";
import styles from "./contact.module.css";

/* Le contact : une pastille noire posée sur un tirage, sur la table crème
   du reste du site.

   Cliquée, elle s'ouvre en place et devient le formulaire, la même boîte
   noire qui s'étire, ses trois points qui deviennent une croix, les champs
   qui montent un à un. La croix (ou Échap) la referme en pastille. */

type Statut = "repos" | "envoi" | "envoye" | "erreur";

const CHAMPS = [
  { nom: "nom", label: "Nom", type: "text", indice: "Alice Paydémervey", auto: "name", requis: true },
  { nom: "email", label: "Adresse mail", type: "email", indice: "alice.paydémervey@mail.fr", auto: "email", requis: true },
  { nom: "telephone", label: "Téléphone", type: "tel", indice: "+33 6 00 00 00 00", auto: "tel", requis: false },
] as const;

export default function Contact() {
  const racine = useRef<HTMLElement>(null);
  const panneau = useRef<HTMLDivElement>(null);
  const entete = useRef<HTMLButtonElement>(null);
  const formulaire = useRef<HTMLFormElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const entree = useRef<gsap.core.Timeline | null>(null);
  const bascule = useRef<gsap.core.Timeline | null>(null);
  const [ouvert, setOuvert] = useState(false);
  const [statut, setStatut] = useState<Statut>("repos");
  const id = useId();

  useLayoutEffect(() => {
    const ctx = gsap.context(() => {
      gsap.set("[data-croix]", { autoAlpha: 0, rotation: -90 });
      gsap.set(formulaire.current, { autoAlpha: 0 });
      entree.current = gsap
        .timeline({ paused: true })
        .fromTo(
          "[data-fond]",
          { autoAlpha: 0, y: 70, rotation: 3 },
          { autoAlpha: 1, y: 0, rotation: -1.4, duration: 1.4, ease: "pose" },
        )
        .from("[data-coin]", { autoAlpha: 0, y: 8, duration: 0.9, ease: "pose", stagger: 0.08 }, 0.6)
        .fromTo(
          panneau.current,
          { autoAlpha: 0, y: 24, scale: 0.9 },
          { autoAlpha: 1, y: 0, scale: 1, duration: 1.1, ease: "pose" },
          0.35,
        );
    }, racine);
    return () => ctx.revert();
  }, []);

  /* La fumée se montre dès qu'elle peut jouer ; elle a pu commencer avant
     l'hydratation, d'où la vérification de `readyState`. Sans mouvement,
     elle reste figée sur sa première image. */
  useEffect(() => {
    const v = video.current;
    if (!v) return;
    const prete = () => v.setAttribute("data-prete", "");
    if (v.readyState >= 3) prete();
    v.addEventListener("canplay", prete);
    if (mouvementReduit()) v.pause();
    return () => v.removeEventListener("canplay", prete);
  }, []);

  useEntree(() => {
    if (mouvementReduit()) entree.current?.progress(1);
    else entree.current?.play(0);
  });

  /* L'ouverture et la fermeture de la pastille. Les dimensions sont lues
     au moment du geste : l'écran a pu changer depuis le chargement. */
  useEffect(() => {
    const p = panneau.current;
    const f = formulaire.current;
    if (!p || !f) return;
    bascule.current?.kill();
    const champs = f.querySelectorAll("[data-champ]");
    const reduit = mouvementReduit();
    const tl = gsap.timeline({ defaults: { ease: "bascule" } });

    if (ouvert) {
      const largeur = Math.min(616, innerWidth - 32);
      const hauteur = Math.min(592, innerHeight - (innerWidth < 768 ? 208 : 136));
      tl.to("[data-dots]", { autoAlpha: 0, rotation: 90, duration: 0.35, ease: "power2.in" }, 0)
        .to("[data-croix]", { autoAlpha: 1, rotation: 0, duration: 0.5, ease: "pose" }, 0.3)
        .to(p, { width: largeur, height: hauteur, borderRadius: 8, padding: "10px 20px 17px", duration: 0.95 }, 0)
        .to(entete.current, { height: 19, duration: 0.95 }, 0)
        .set(f, { autoAlpha: 1 }, 0.45)
        .fromTo(
          champs,
          { autoAlpha: 0, y: 22 },
          { autoAlpha: 1, y: 0, duration: 0.9, ease: "pose", stagger: 0.07 },
          0.5,
        )
        .add(() => f.querySelector<HTMLInputElement>("input")?.focus({ preventScroll: true }), 0.9);
    } else if (bascule.current) {
      tl.to(champs, { autoAlpha: 0, y: 12, duration: 0.3, ease: "power2.in", stagger: { each: 0.03, from: "end" } }, 0)
        .set(f, { autoAlpha: 0 }, 0.35)
        .to("[data-croix]", { autoAlpha: 0, rotation: -90, duration: 0.3, ease: "power2.in" }, 0)
        .to("[data-dots]", { autoAlpha: 1, rotation: 0, duration: 0.5, ease: "pose" }, 0.55)
        .to(p, { width: 150, height: 47, borderRadius: 4, padding: "10px 10px 10px", duration: 0.8 }, 0.25)
        .to(entete.current, { height: 27, duration: 0.8 }, 0.25);
    }
    if (reduit) tl.progress(1);
    bascule.current = tl;
  }, [ouvert]);

  /* Échap referme. */
  useEffect(() => {
    if (!ouvert) return;
    const touche = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOuvert(false);
        entete.current?.focus();
      }
    };
    addEventListener("keydown", touche);
    return () => removeEventListener("keydown", touche);
  }, [ouvert]);

  async function envoyer(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (statut === "envoi") return;
    const donnees = Object.fromEntries(new FormData(e.currentTarget));
    setStatut("envoi");
    try {
      const r = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(donnees),
      });
      if (!r.ok) throw new Error(String(r.status));
      setStatut("envoye");
      formulaire.current?.reset();
    } catch {
      setStatut("erreur");
    }
  }

  return (
    <main ref={racine} className={styles.contact}>
      <h1 className="sr-only">Contact</h1>
      {/* Un tirage posé sur la table : la fumée (trouvée sur cosmos.so,
          d'après @nicholaspjm sur Instagram), avec sa légende. */}
      <figure className={styles.tirage} data-fond aria-hidden="true">
        <div className={styles.cliche}>
        <Image src={fond} alt="" fill sizes="100vw" placeholder="blur" preload className={styles.image} />
        <video
          ref={video}
          className={styles.video}
          autoPlay
          muted
          loop
          playsInline
          preload="auto"
          poster="/videos/contact-fumee.jpg"
        >
          <source src="/videos/contact-fumee.webm" type="video/webm" />
          <source src="/videos/contact-fumee.mp4" type="video/mp4" />
        </video>
        </div>
        <figcaption className={styles.legende}>
          <span>Maison Barrere</span>
          <span>Écrire à l’atelier</span>
        </figcaption>
      </figure>
      <Nav />

      <p className={`${styles.coin} ${styles.coinGauche}`} data-coin>
        Commandes en message privé, ou par le formulaire
      </p>
      <a
        className={`${styles.coin} ${styles.coinDroit}`}
        href="https://instagram.com/maison_barrere"
        target="_blank"
        rel="noreferrer"
        data-coin
      >
        @maison_barrere ↗
      </a>

      <p className={styles.invite} data-invite aria-hidden="true">
        Cliquez pour écrire à l’atelier
      </p>

      <div ref={panneau} className={styles.panneau} data-ouvert={ouvert || undefined} data-entree>
        <button
          ref={entete}
          type="button"
          className={styles.entete}
          aria-expanded={ouvert}
          aria-controls={`${id}-formulaire`}
          onClick={() => setOuvert((o) => !o)}
        >
          <span>Contact</span>
          <span className={styles.icone} aria-hidden="true">
            <span className={styles.deroule} data-dots>
              <Chevron />
            </span>
            <svg className={styles.croix} width="15" height="17" viewBox="0 0 15 17" fill="none" data-croix>
              <path d="m2.5 3.5 10 10m0-10-10 10" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
            </svg>
          </span>
          <span className="sr-only">{ouvert ? "Fermer le formulaire" : "Ouvrir le formulaire"}</span>
        </button>

        <form
          ref={formulaire}
          id={`${id}-formulaire`}
          className={styles.formulaire}
          onSubmit={envoyer}
          inert={!ouvert}
          aria-hidden={!ouvert}
        >
          <div className={styles.champs}>
            {CHAMPS.map((c) => (
              <label key={c.nom} className={styles.champ} data-champ>
                <span className={styles.label}>{c.label}</span>
                <input
                  className={styles.saisie}
                  name={c.nom}
                  type={c.type}
                  placeholder={c.indice}
                  autoComplete={c.auto}
                  required={c.requis}
                  maxLength={c.nom === "telephone" ? 40 : 160}
                />
                <span className={styles.trait}>
                  <Image src={trait} alt="" width={576} height={1} className={styles.traitImage} />
                </span>
              </label>
            ))}
            <label className={`${styles.champ} ${styles.message}`} data-champ>
              <span className={styles.label}>Message</span>
              <textarea
                className={styles.saisie}
                name="message"
                placeholder="En quelques mots"
                required
                maxLength={4000}
              />
              <span className={styles.trait}>
                <Image src={trait} alt="" width={576} height={1} className={styles.traitImage} />
              </span>
            </label>
            {/* Piège à robots : invisible, laissé vide par les humains. */}
            <input className={styles.piege} name="site" tabIndex={-1} autoComplete="off" aria-hidden="true" />
          </div>

          <div className={styles.pied} data-champ>
            <button type="submit" className={styles.envoyer} disabled={statut === "envoi"}>
              {statut === "envoi" ? "Envoi…" : "Envoyer"}
            </button>
            <p className={styles.statut} role="status">
              {statut === "envoye" && "Merci, votre message est bien parti."}
              {statut === "erreur" && (
                <>
                  L’envoi a échoué. Écrivez-nous sur{" "}
                  <a href="https://instagram.com/maison_barrere" target="_blank" rel="noreferrer">
                    @maison_barrere
                  </a>
                  .
                </>
              )}
            </p>
          </div>
        </form>
      </div>
    </main>
  );
}
