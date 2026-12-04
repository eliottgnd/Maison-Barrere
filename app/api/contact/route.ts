import { NextResponse } from "next/server";

/* Réception du formulaire de contact.

   Les messages vont à Juliette (CONTACT_TO, par défaut sa boîte Gmail).
   Deux façons de les lui faire parvenir, essayées dans cet ordre :

   1. Resend, si RESEND_API_KEY est définie : l'envoi part de
      contact@maisonbarrere.fr (le domaine doit être vérifié chez Resend),
      ou de CONTACT_FROM si elle est définie.
   2. Sinon FormSubmit (formsubmit.co), qui ne demande ni compte ni clé.
      Au tout premier message, FormSubmit écrit à la boîte destinataire
      pour qu'on confirme l'adresse : il suffit de cliquer sur son lien,
      une fois ; les messages suivants arrivent directement.

   Si l'envoi échoue, la route le dit au lieu de faire croire à un envoi
   réussi : le formulaire renvoie alors vers Instagram. */

export const runtime = "nodejs";

const MAX = { nom: 120, email: 180, telephone: 40, message: 4000 };

function nettoie(valeur: unknown, max: number): string {
  if (typeof valeur !== "string") return "";
  // Les retours à la ligne restent, les autres caractères de contrôle sautent.
  return valeur.replace(/[\u0000-\u0009\u000B-\u001F\u007F]/g, "").trim().slice(0, max);
}

function echappe(texte: string): string {
  return texte.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
}

export async function POST(requete: Request) {
  let corps: Record<string, unknown>;
  try {
    corps = await requete.json();
  } catch {
    return NextResponse.json({ erreur: "Requête illisible." }, { status: 400 });
  }

  // Le piège à robots a été rempli : on fait comme si de rien n'était.
  if (typeof corps.site === "string" && corps.site.length > 0) {
    return NextResponse.json({ ok: true });
  }

  const nom = nettoie(corps.nom, MAX.nom);
  const email = nettoie(corps.email, MAX.email);
  const telephone = nettoie(corps.telephone, MAX.telephone);
  const message = nettoie(corps.message, MAX.message);

  if (!nom || !message || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return NextResponse.json({ erreur: "Champs manquants ou invalides." }, { status: 422 });
  }

  const cle = process.env.RESEND_API_KEY;
  const destinataire = process.env.CONTACT_TO ?? "barrerejuliette@gmail.com";

  const lignes = [
    `Nom : ${nom}`,
    `E-mail : ${email}`,
    ...(telephone ? [`Téléphone : ${telephone}`] : []),
    "",
    message,
  ].join("\n");

  const envoye = cle
    ? await parResend(cle, destinataire, nom, email, lignes)
    : await parFormSubmit(destinataire, nom, email, telephone, message);
  if (!envoye) return NextResponse.json({ erreur: "Envoi refusé." }, { status: 502 });

  return NextResponse.json({ ok: true });
}

async function parResend(cle: string, a: string, nom: string, email: string, lignes: string): Promise<boolean> {
  const reponse = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${cle}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      from: process.env.CONTACT_FROM ?? "Maison Barrere <contact@maisonbarrere.fr>",
      to: [a],
      reply_to: email,
      subject: `Nouveau message de ${nom}`,
      text: lignes,
      html: `<pre style="font:15px/1.5 -apple-system,Helvetica,Arial,sans-serif;white-space:pre-wrap">${echappe(lignes)}</pre>`,
    }),
  });
  if (!reponse.ok) console.error("[contact] Resend a refusé l'envoi :", reponse.status, await reponse.text());
  return reponse.ok;
}

async function parFormSubmit(
  a: string,
  nom: string,
  email: string,
  telephone: string,
  message: string,
): Promise<boolean> {
  try {
    const reponse = await fetch(`https://formsubmit.co/ajax/${encodeURIComponent(a)}`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({
        Nom: nom,
        "Adresse mail": email,
        ...(telephone ? { Téléphone: telephone } : {}),
        Message: message,
        _replyto: email,
        _subject: `Maison Barrere · nouveau message de ${nom}`,
        _template: "table",
        _captcha: "false",
      }),
    });
    const corps = (await reponse.json().catch(() => ({}))) as { success?: string | boolean; message?: string };
    const ok = reponse.ok && String(corps.success) === "true";
    if (!ok) console.error("[contact] FormSubmit a refusé l'envoi :", reponse.status, corps.message);
    return ok;
  } catch (e) {
    console.error("[contact] FormSubmit injoignable :", e);
    return false;
  }
}
