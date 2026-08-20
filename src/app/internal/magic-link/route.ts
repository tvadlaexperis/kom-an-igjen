import { NextResponse } from "next/server";
import { erTillattEpost } from "@/lib/internalAllowlist";
import { lesMagicLinkToken } from "@/lib/internalMagicLink";
import { settInternalSesjon } from "@/lib/internalSesjon";

// Egen Route Handler, ikke logg-inn/page.tsx — cookies().set() (i settInternalSesjon)
// kan kun kalles i en Server Action eller Route Handler, ikke under rendering av en
// vanlig Server Component-side.
export async function GET(request: Request) {
  const token = new URL(request.url).searchParams.get("token");
  const epost = token ? lesMagicLinkToken(token) : null;

  if (!epost || !erTillattEpost(epost)) {
    return NextResponse.redirect(new URL("/internal/logg-inn?feil=1", request.url));
  }

  await settInternalSesjon(epost);
  return NextResponse.redirect(new URL("/internal", request.url));
}
