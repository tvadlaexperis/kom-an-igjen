import { redirect } from "next/navigation";

// Standalone /opprett er pensjonert — arrangementer opprettes nå fra teamets
// egen side. Redirect for gamle lenker/bokmerker.
export default function OpprettPage() {
  redirect("/experis-bergen/opprett");
}
