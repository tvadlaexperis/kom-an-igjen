// Delt HTML-brevmal for transaksjonelle e-poster (magic-link, invitasjoner).
// Samme flate, rundede design-språk som appen selv (jf. design-brief i claude.md),
// men med en fast aksentfarge (appens lyse --primary, Vinblå) — ikke appens
// brukervalgte tema, siden e-post rendres server-side uten tilgang til
// mottakerens localStorage-tema.
const PRIMÆR = "#1b2a5e";
const BAKGRUNN = "#f2f2f7";
const OVERFLATE = "#ffffff";
const TEKST = "#1d1d1f";

export function escapeHtml(verdi: string): string {
  return verdi
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export type EpostFooterLenke = { tekst: string; url: string };

type EpostMalInput = {
  forhandsvisning: string;
  innholdHtml: string;
  knapp?: { tekst: string; url: string };
  footerLenker?: EpostFooterLenke[];
};

export function byggEpostHtml({ forhandsvisning, innholdHtml, knapp, footerLenker }: EpostMalInput): string {
  const knappHtml = knapp
    ? `<tr>
        <td align="center" style="padding:28px 32px 32px;text-align:center;">
          <a href="${knapp.url}" style="display:inline-block;background:${PRIMÆR};color:#ffffff;font-weight:600;font-size:16px;text-decoration:none;padding:14px 32px;border-radius:999px;">${escapeHtml(knapp.tekst)}</a>
        </td>
      </tr>`
    : "";

  const footerHtml =
    footerLenker && footerLenker.length > 0
      ? `<tr>
          <td align="center" style="padding:20px 32px 28px;border-top:1px solid ${BAKGRUNN};text-align:center;">
            <p style="margin:16px 0 0;font-size:12px;line-height:1.6;color:#8e8e93;">
              ${footerLenker
                .map((l) => `<a href="${l.url}" style="color:#8e8e93;text-decoration:underline;">${escapeHtml(l.tekst)}</a>`)
                .join(' <span style="color:#c7c7cc;">·</span> ')}
            </p>
          </td>
        </tr>`
      : "";

  const bunnpaddingHtml = footerHtml
    ? ""
    : `<tr>
        <td style="padding:0 32px 32px;"></td>
      </tr>`;

  return `<!doctype html>
<html lang="nb">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
  </head>
  <body style="margin:0;padding:0;background:${BAKGRUNN};font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;">
    <div style="display:none;max-height:0;overflow:hidden;opacity:0;">${escapeHtml(forhandsvisning)}</div>
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${BAKGRUNN};padding:32px 16px;">
      <tr>
        <td align="center">
          <table role="presentation" width="100%" style="max-width:480px;background:${OVERFLATE};border-radius:24px;">
            <tr>
              <td style="padding:32px 32px 0;">
                <span style="font-size:22px;font-weight:800;letter-spacing:-0.02em;color:${PRIMÆR};">Kom<span style="display:inline-block;width:3px;height:9px;margin:0 1px;border-radius:999px;background:${PRIMÆR};transform:translate(2px,-10px) rotate(45deg);"></span>an</span>
              </td>
            </tr>
            <tr>
              <td style="padding:20px 32px 4px;color:${TEKST};font-size:15px;line-height:1.6;">
                ${innholdHtml}
              </td>
            </tr>
            ${knappHtml}
            ${footerHtml}
            ${bunnpaddingHtml}
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`;
}
