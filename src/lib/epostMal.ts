// Delt HTML-brevmal for transaksjonelle e-poster (magic-link, invitasjoner).
// Samme flate, rundede design-språk som appen selv (jf. design-brief i claude.md),
// men med burgunderrødt som fast aksentfarge — ikke appens brukervalgte
// --primary, siden e-post rendres server-side uten tilgang til mottakerens
// localStorage-tema.
const BURGUNDER = "#6b0000";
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

type EpostMalInput = {
  forhandsvisning: string;
  innholdHtml: string;
  knapp?: { tekst: string; url: string };
};

export function byggEpostHtml({ forhandsvisning, innholdHtml, knapp }: EpostMalInput): string {
  const knappHtml = knapp
    ? `<tr>
        <td align="center" style="padding:28px 32px 4px;text-align:center;">
          <a href="${knapp.url}" style="display:inline-block;background:${BURGUNDER};color:#ffffff;font-weight:600;font-size:16px;text-decoration:none;padding:14px 32px;border-radius:999px;">${escapeHtml(knapp.tekst)}</a>
        </td>
      </tr>`
    : "";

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
                <span style="font-size:22px;font-weight:800;letter-spacing:-0.02em;color:${BURGUNDER};">eVent</span>
              </td>
            </tr>
            <tr>
              <td style="padding:20px 32px 4px;color:${TEKST};font-size:15px;line-height:1.6;">
                ${innholdHtml}
              </td>
            </tr>
            ${knappHtml}
            <tr>
              <td style="padding:0 32px 32px;"></td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`;
}
