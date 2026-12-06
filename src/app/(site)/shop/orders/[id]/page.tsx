import { notFound, redirect } from "next/navigation";
import { z } from "zod";
import { staffAuthOrigin } from "@/lib/auth/review-editor-policy";
import { shopOrigin } from "@/lib/site-host/shop-host";

export default async function PreviousOrderAdmissionsPage({ params }: { params: Promise<{ id: string }> }) {
  const id = z.uuid().safeParse((await params).id);
  if (!id.success) notFound();
  redirect((shopOrigin() ? staffAuthOrigin() : "") + "/me/orders/" + id.data + "/admissions");
}
