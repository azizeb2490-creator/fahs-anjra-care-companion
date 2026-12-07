import { renderToStaticMarkup } from "react-dom/server";
import { attestationLanguages, CENTRE } from "@/lib/attestations";
import { pickBi, readBi } from "@/lib/bi";
import type { Attestation } from "@/lib/types";

// Shared by the on-screen document and the isolated print frame.
export const attestationDocumentCss = `
.attestation-document {
  background: var(--document-paper); color: var(--document-ink); font-family: Inter, Arial, sans-serif;
  width: 100%; max-width: 210mm; margin-inline: auto; box-sizing: border-box; padding: 10mm;
  line-height: 1.65; letter-spacing: 0; overflow-wrap: anywhere;
  display: flex; flex-direction: column; min-height: 297mm;
}
.attestation-document table { width: 100%; border-collapse: collapse; table-layout: fixed; flex: 1 1 auto; }
.attestation-document td { padding: 0; }
.attestation-document header { border-bottom: 1px solid var(--document-rule); padding-bottom: 4mm; margin-bottom: 5mm; }
.attestation-document header img { height: 26mm; width: auto; max-width: 55mm; object-fit: contain; margin: 0 auto 3mm; display: block; }
.attestation-document .centre-name { text-align: center; font-weight: 600; font-size: 15px; }
.attestation-document [lang=ar] { font-family: 'IBM Plex Sans Arabic', Arial, sans-serif; }
.attestation-document .document-metadata { display: flex; justify-content: space-between; flex-wrap: wrap; gap: 2mm; font-size: 11px; margin-top: 3mm; }
.attestation-document section { padding-block: 4mm 6mm; }
.attestation-document section + section { border-top: 1px solid var(--document-rule); }
.attestation-document h2 { font-size: 18px; text-align: center; margin: 0 0 5mm; line-height: 1.5; break-after: avoid; }
.attestation-document .document-body { font-size: 13px; white-space: pre-wrap; }
.attestation-document section[lang=ar] .document-body { font-size: 15px; line-height: 1.9; }
.attestation-document .document-body.compact { font-size: 12px; }
.attestation-document section[lang=ar] .document-body.compact { font-size: 13px; }
.attestation-document .signature { text-align: end; font-size: 12px; margin-top: 6mm; min-height: 9mm; break-inside: avoid; }
.attestation-document footer { border-top: 1px solid var(--document-rule); font-size: 10px; text-align: center; padding-top: 3mm; margin-top: 4mm; }
.attestation-document footer p { margin: 1mm 0; }
.attestation-document bdi[dir=ltr] { unicode-bidi: isolate; white-space: nowrap; }
@media print {
  @page { size: A4; margin: 12mm; }
  .attestation-document { max-width: none; padding: 0; min-height: 273mm; }
  .attestation-document thead { display: table-header-group; }
  .attestation-document section { break-inside: auto; }
  .attestation-document .document-body { orphans: 3; widows: 3; }
}
`;

function DocumentText({ text }: { text: string }) {
  // Isolate numeric/reference runs inside Arabic as well as French content.
  return (
    <>
      {text.split(/([A-Za-z]*-?\d[\dA-Za-z:@./+-]*\d|\d)/g).map((part, i) =>
        /\d/.test(part) ? (
          <bdi dir="ltr" key={i}>
            {part}
          </bdi>
        ) : (
          <span key={i}>{part}</span>
        ),
      )}
    </>
  );
}

export function AttestationDocument({ attestation }: { attestation: Attestation }) {
  const languages = attestationLanguages(attestation.langMode);
  const body = readBi(attestation.resolvedBody);
  const title = readBi(attestation.templateTitle);
  return (
    <article className="attestation-document" aria-label="Attestation A4" dir="ltr">
      <style>{attestationDocumentCss}</style>
      <table>
        <thead>
          <tr>
            <td>
              <header>
                {CENTRE.logoUrl && <img src={CENTRE.logoUrl} alt="Logo CAPA Al Bahraouiyine" />}
                {languages.map((lang) => (
                  <div
                    key={lang}
                    lang={lang}
                    dir={lang === "ar" ? "rtl" : "ltr"}
                    className="centre-name"
                  >
                    {pickBi(CENTRE.name, lang)}
                  </div>
                ))}
                <div className="document-metadata">
                  <span>
                    {attestation.langMode === "ar"
                      ? "المرجع"
                      : attestation.langMode === "fr"
                        ? "Référence"
                        : "المرجع / Référence"}{" "}
                    : <bdi dir="ltr">{attestation.reference}</bdi>
                  </span>
                  <span>
                    {attestation.langMode === "ar"
                      ? "التاريخ"
                      : attestation.langMode === "fr"
                        ? "Date"
                        : "التاريخ / Date"}{" "}
                    : <bdi dir="ltr">{attestation.issuedDate}</bdi>
                  </span>
                </div>
              </header>
            </td>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td>
              {languages.map((lang) => (
                <section key={lang} lang={lang} dir={lang === "ar" ? "rtl" : "ltr"}>
                  <h2>{title[lang]}</h2>
                  <div className={`document-body${body[lang].length > 1400 ? " compact" : ""}`}>
                    <DocumentText text={body[lang]} />
                  </div>
                  <div className="signature">
                    {lang === "ar"
                      ? "الإدارة — التوقيع والختم"
                      : "La direction — Signature et cachet"}
                  </div>
                </section>
              ))}
            </td>
          </tr>
        </tbody>
      </table>
      <footer>
        {languages.map((lang) => (
          <p key={lang} lang={lang} dir={lang === "ar" ? "rtl" : "ltr"}>
            {pickBi(CENTRE.address, lang)}
          </p>
        ))}
        <p dir="ltr">
          {CENTRE.phone && <>Tél. {CENTRE.phone} · </>}
          {CENTRE.gsm && <>GSM {CENTRE.gsm} · </>}
          {CENTRE.email}
        </p>
        {languages.map((lang) => (
          <p key={lang} lang={lang} dir={lang === "ar" ? "rtl" : "ltr"}>
            {lang === "ar"
              ? "وثيقة سرية — للاستخدام الداخلي"
              : "Document confidentiel — usage interne"}
          </p>
        ))}
      </footer>
    </article>
  );
}

export async function printAttestation(attestation: Attestation): Promise<void> {
  const frame = document.createElement("iframe");
  frame.className = "attestation-print-frame";
  frame.title = "Impression de l’attestation";
  document.body.append(frame);
  const win = frame.contentWindow;
  if (!win) {
    frame.remove();
    throw new Error("Impossible d’ouvrir l’impression.");
  }
  win.document.open();
  const styles = getComputedStyle(document.documentElement);
  const printTokens = ["--document-paper", "--document-ink", "--document-rule"]
    .map((name) => `${name}:${styles.getPropertyValue(name)};`)
    .join("");
  win.document.write(
    `<!doctype html><html lang="${attestation.langMode === "fr" ? "fr" : "ar"}"><head><meta charset="utf-8"><base href="${window.location.origin}/"><title></title><style>:root{${printTokens}}body{margin:0}</style><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=IBM+Plex+Sans+Arabic:wght@400;500;600;700&family=Inter:wght@400;500;600;700&display=swap"></head><body>${renderToStaticMarkup(<AttestationDocument attestation={attestation} />)}</body></html>`,
  );
  win.document.close();
  win.document.title = attestation.reference;
  await new Promise<void>((resolve) => {
    if (win.document.readyState === "complete") resolve();
    else frame.addEventListener("load", () => resolve(), { once: true });
  });
  await win.document.fonts.ready;
  await Promise.all(
    Array.from(win.document.images).map(
      (img) =>
        new Promise<void>((resolve) => {
          if (img.complete) resolve();
          img.addEventListener("load", () => resolve(), { once: true });
          img.addEventListener("error", () => resolve(), { once: true });
        }),
    ),
  );
  win.addEventListener("afterprint", () => frame.remove(), { once: true });
  win.focus();
  win.print();
}
