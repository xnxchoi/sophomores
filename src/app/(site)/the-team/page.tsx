import { getTranslations } from "next-intl/server";
import type { Metadata } from "next";
import { connection } from "next/server";
import { notFound } from "next/navigation";
import { getPayload } from "payload";
import config from "@payload-config";
import { loadTeamRoster } from "@/lib/content/team-roster.server";
import { TeamCredits } from "./team-credits";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("PageMetadata");
  return {
    title: t("team"),
    robots: { index: false, follow: false }
  };
}

export default async function TeamPage() {
  await connection();
  // Published roster entries only. With nobody to show (or a failed read), the page doesn't exist yet: 404
  // (owner, 30 Nov).
  let people: Awaited<ReturnType<typeof loadTeamRoster>> = [];
  try {
    people = await loadTeamRoster(await getPayload({ config }));
  } catch {
    console.error("The Team roster is unavailable.");
  }
  if (people.length === 0) notFound();
  return <TeamCredits people={people} />;
}
