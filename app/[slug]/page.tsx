import { pageMetadata, SitePageView } from "@/app/_site/render";

// Rendered on each request: some pages show the grid of the day. Unknown slugs get a 404.
export const dynamic = "force-dynamic";

type Props = Readonly<{ params: Promise<{ slug: string }> }>;

export async function generateMetadata({ params }: Props) {
  return pageMetadata((await params).slug, "fr");
}

export default async function Page({ params }: Props) {
  return <SitePageView slug={(await params).slug} locale="fr" />;
}
