import { NextResponse } from "next/server";

/* Réception du formulaire de contact.

   Le message part par e-mail via l'API REST de Resend, appelée au `fetch` :
   pas de dépendance à installer. Trois variables d'environnement :

   - RESEND_API_KEY : la clé Resend (obligatoire) ;
   - CONTACT_TO     : la boîte qui reçoit les messages (obligatoire) ;
   - CONTACT_FROM   : l'expéditeur, sur un domaine vérifié chez Resend
                      (par défaut, le domaine bac à sable de Resend).

   Sans clé ni destinataire, la route répond en erreur au lieu de faire
   croire à un envoi réussi : le formulaire renvoie alors vers Instagram. */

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
  const destinataire = process.env.CONTACT_TO;
  if (!cle || !destinataire) {
    console.error("[contact] RESEND_API_KEY ou CONTACT_TO manquant : message non envoyé.");
    return NextResponse.json({ erreur: "Envoi indisponible." }, { status: 503 });
  }

  const lignes = [
    `Nom : ${nom}`,
    `E-mail : ${email}`,
    ...(telephone ? [`Téléphone : ${telephone}`] : []),
    "",
    message,
  ].join("\n");

  const reponse = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${cle}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      from: process.env.CONTACT_FROM ?? "Maison Barrere <onboarding@resend.dev>",
      to: [destinataire],
      reply_to: email,
      subject: `Nouveau message de ${nom}`,
      text: lignes,
      html: `<pre style="font:15px/1.5 -apple-system,Helvetica,Arial,sans-serif;white-space:pre-wrap">${echappe(lignes)}</pre>`,
    }),
  });

  if (!reponse.ok) {
    console.error("[contact] Resend a refusé l'envoi :", reponse.status, await reponse.text());
    return NextResponse.json({ erreur: "Envoi refusé." }, { status: 502 });
  }

  return NextResponse.json({ ok: true });
}
