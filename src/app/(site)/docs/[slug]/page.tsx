import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { DocsArticle } from "@/components/site/DocsArticle";
import { DOCS, DOCS_BY_SLUG } from "@/lib/site/docs";
import { pageMetadata } from "@/lib/site/metadata";

interface DocPageProps {
  readonly params: Promise<{ readonly slug: string }>;
}

export function generateStaticParams() {
  return DOCS.map((doc) => ({ slug: doc.slug }));
}

export async function generateMetadata({ params }: DocPageProps): Promise<Metadata> {
  const { slug } = await params;
  const doc = DOCS_BY_SLUG.get(slug);
  if (!doc) return { title: "Documentation not found" };
  return pageMetadata({
    title: doc.title,
    description: doc.summary,
    path: `/docs/${doc.slug}`,
    keywords: ["JSA documentation", doc.title, doc.group],
  });
}

export default async function DocPage({ params }: DocPageProps) {
  const { slug } = await params;
  const doc = DOCS_BY_SLUG.get(slug);
  if (!doc) notFound();
  const index = DOCS.findIndex((item) => item.slug === doc.slug);
  const prev = index > 0 ? DOCS[index - 1] : undefined;
  const next = index >= 0 && index < DOCS.length - 1 ? DOCS[index + 1] : undefined;
  return <DocsArticle doc={doc} prev={prev} next={next} />;
}
