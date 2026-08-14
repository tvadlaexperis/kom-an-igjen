"use server";

import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db } from "@/db";
import { personer } from "@/db/schema";

// Adminadgang er simulert i denne fasen (ingen passordsjekk ennå) — se claude.md.
export async function godkjennPerson(kortkode: string, personId: string) {
  await db.update(personer).set({ verified: true }).where(eq(personer.id, personId));
  revalidatePath(`/a/${kortkode}`);
}
