import { getAdminUser } from "@/app/admin/auth";
import { clearErrors, listErrors } from "@/lib/error-reports";

export const dynamic = "force-dynamic";
const notFound = () => Response.json({ error: "not_found" }, { status: 404 });

export async function GET(request: Request) {
  if (!(await getAdminUser(request))) return notFound();
  return Response.json(
    { errors: await listErrors() },
    { headers: { "Cache-Control": "no-store" } },
  );
}

/** Deletes one error group (`?fingerprint=`) once fixed, or every group. */
export async function DELETE(request: Request) {
  if (!(await getAdminUser(request))) return notFound();
  const fingerprint = new URL(request.url).searchParams.get("fingerprint") ?? undefined;
  if (fingerprint !== undefined && !/^[a-f0-9]{32}$/.test(fingerprint))
    return Response.json({ error: "invalid_fingerprint" }, { status: 400 });
  await clearErrors(fingerprint);
  return Response.json({ ok: true });
}
