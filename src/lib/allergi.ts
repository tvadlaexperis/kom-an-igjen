export function normaliserAllergi(allergi: string): string {
  const trimmet = allergi.trim();
  if (!trimmet) return "";
  return trimmet.charAt(0).toLocaleUpperCase("nb-NO") + trimmet.slice(1).toLocaleLowerCase("nb-NO");
}
