import type { Metadata } from "next";

export function pageMetadata({
  title,
  description,
  path,
  keywords,
}: {
  readonly title: string | { readonly absolute: string };
  readonly description: string;
  readonly path: string;
  readonly keywords?: readonly string[];
}): Metadata {
  const resolvedTitle = typeof title === "string" ? title : title.absolute;
  return {
    title,
    description,
    ...(keywords?.length ? { keywords: [...keywords] } : {}),
    alternates: { canonical: path },
    openGraph: {
      title: resolvedTitle,
      description,
      url: path,
      type: "website",
      siteName: "JSA",
      images: [{ url: "/opengraph-image", width: 1200, height: 630, alt: "JSA — JavaScript Analytics" }],
    },
    twitter: {
      card: "summary_large_image",
      title: resolvedTitle,
      description,
      images: ["/opengraph-image"],
    },
  };
}
