import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Projet from "@/components/archives/Projet";
import { ARCHIVES, archive } from "@/components/archives/donnees";

export function generateStaticParams() {
  return ARCHIVES.map((a) => ({ slug: a.slug }));
}

export const dynamicParams = false;

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const a = archive((await params).slug);
  if (!a) return {};
  return { title: a.nom.join(" "), description: a.texte };
}

export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  if (!archive(slug)) notFound();
  return <Projet slug={slug} />;
}
