/**
 * Table-based consent email HTML (Gmail / Outlook safe).
 * Portal palette: ivory #F8F6F2, forest #1F4D3F, charcoal #1E1E1E, muted #5F6368, border #E8E5DF.
 */

export type ConsentEmailTemplateData = {
  variant: "ITR" | "GST";
  /** Absolute logo URL e.g. https://example.com/logo.png */
  logoUrl: string;
  clientName: string;
  serviceName: string;
  financialYear: string;
  regime: string;
  engagementPeriod?: string;
  consentLink: string;
  employeeName: string;
  employeeDesignation: string;
  employeeEmail: string;
  employeePhone: string;
  currentYear: string;
};

const CONSENT_EMAIL_HTML_ITR = `<!DOCTYPE html>
<html lang="en" xmlns="http://www.w3.org/1999/xhtml">
<head>
  <meta http-equiv="Content-Type" content="text/html; charset=UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <meta name="x-apple-disable-message-reformatting" />
  <title>Consent Required</title>
</head>
<body style="margin:0;padding:0;background-color:#F8F6F2;font-family:Georgia,'Times New Roman',Times,serif;color:#1E1E1E;-webkit-text-size-adjust:100%;-ms-text-size-adjust:100%;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color:#F8F6F2;">
    <tr>
      <td align="center" style="padding:32px 16px;">
        <table role="presentation" width="600" cellspacing="0" cellpadding="0" border="0" style="width:100%;max-width:600px;">
          <tr>
            <td align="center" style="padding:0 0 24px;">
              <img src="{{logoUrl}}" width="180" alt="Smarkitals Strategist LLP" style="display:block;margin:0 auto;max-width:180px;height:auto;border:0;outline:none;text-decoration:none;-ms-interpolation-mode:bicubic;" />
              <p style="margin:16px 0 0;font-size:10px;font-weight:600;letter-spacing:0.12em;text-transform:uppercase;color:#1F4D3F;font-family:Arial,Helvetica,sans-serif;">Smarkitals Strategist LLP</p>
              <p style="margin:4px 0 0;font-size:11px;line-height:1.4;color:#5F6368;font-family:Arial,Helvetica,sans-serif;">Secure Digital Engagement System</p>
              <div style="margin:14px auto 0;width:160px;height:1px;background-color:#E8E5DF;font-size:0;line-height:0;">&nbsp;</div>
            </td>
          </tr>
          <tr>
            <td align="center" style="padding:0 0 20px;">
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0">
                <tr>
                  <td align="center" style="background-color:#1F4D3F;border-radius:8px 8px 0 0;padding:22px 24px;">
                    <p style="margin:0;font-size:11px;font-weight:600;letter-spacing:0.14em;text-transform:uppercase;color:#F8F6F2;font-family:Arial,Helvetica,sans-serif;">Smarkitals Strategist LLP</p>
                    <p style="margin:8px 0 0;font-size:20px;font-weight:600;line-height:1.35;color:#F8F6F2;font-family:Georgia,'Times New Roman',serif;">Digital consent required</p>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
          <tr>
            <td style="background-color:#FFFFFF;border:1px solid #E8E5DF;border-top:none;border-radius:0 0 8px 8px;padding:32px 28px;">
              <p style="margin:0 0 18px;font-size:16px;line-height:1.65;color:#1E1E1E;">Dear {{clientName}},</p>
              <p style="margin:0 0 18px;font-size:15px;line-height:1.7;color:#1E1E1E;">
                We request your formal consent to proceed with <strong>{{serviceName}}</strong> for financial year
                <strong>{{financialYear}}</strong>.
              </p>
              <p style="margin:0 0 24px;font-size:14px;line-height:1.65;color:#5F6368;">
                Please review your engagement letter, filing summary, on our secure portal, then complete OTP verification to authorize filing.
              </p>
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0">
                <tr>
                  <td align="center" style="padding:8px 0 28px;">
                    <a href="{{consentLink}}" target="_blank" style="display:inline-block;background-color:#1F4D3F;color:#F8F6F2;font-family:Arial,Helvetica,sans-serif;font-size:15px;font-weight:600;text-decoration:none;padding:14px 32px;border-radius:6px;mso-padding-alt:0;">Review &amp; provide consent</a>
                  </td>
                </tr>
              </table>
              <p style="margin:0 0 10px;font-size:13px;line-height:1.55;color:#5F6368;">If the button does not work, copy this link into your browser:</p>
              <p style="margin:0 0 28px;word-break:break-all;font-family:Consolas,Monaco,monospace;font-size:12px;line-height:1.5;color:#1E1E1E;">{{consentLink}}</p>
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="border-top:1px solid #E8E5DF;">
                <tr>
                  <td style="padding:24px 0 0;">
                    <p style="margin:0 0 6px;font-size:13px;font-weight:600;color:#1E1E1E;">Regards</p>
                    <p style="margin:0;font-size:14px;line-height:1.6;color:#1E1E1E;">{{employeeName}}</p>
                    <p style="margin:4px 0 0;font-size:13px;line-height:1.5;color:#5F6368;">{{employeeDesignation}}</p>
                    <p style="margin:8px 0 0;font-size:13px;line-height:1.5;color:#5F6368;">
                      <a href="mailto:{{employeeEmail}}" style="color:#1F4D3F;text-decoration:none;">{{employeeEmail}}</a>
                      &nbsp;&middot;&nbsp;{{employeePhone}}
                    </p>
                  </td>
                </tr>
              </table>
              <p style="margin:28px 0 0;font-size:12px;line-height:1.55;color:#5F6368;">
                This link is personal to you. Do not forward it. If you did not expect this message, contact us at
                <a href="mailto:{{employeeEmail}}" style="color:#1F4D3F;text-decoration:none;">{{employeeEmail}}</a>.
              </p>
            </td>
          </tr>
          <tr>
            <td align="center" style="padding:20px 8px 0;font-family:Arial,Helvetica,sans-serif;font-size:11px;line-height:1.5;color:#5F6368;">
              &copy; {{currentYear}} Smarkitals Strategist LLP. All rights reserved.
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;

const CONSENT_EMAIL_HTML_GST = `<!DOCTYPE html>
<html lang="en" xmlns="http://www.w3.org/1999/xhtml">
<head>
  <meta http-equiv="Content-Type" content="text/html; charset=UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <meta name="x-apple-disable-message-reformatting" />
  <title>Consent Required — GST</title>
</head>
<body style="margin:0;padding:0;background-color:#F8F6F2;font-family:Georgia,'Times New Roman',Times,serif;color:#1E1E1E;-webkit-text-size-adjust:100%;-ms-text-size-adjust:100%;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color:#F8F6F2;">
    <tr>
      <td align="center" style="padding:32px 16px;">
        <table role="presentation" width="600" cellspacing="0" cellpadding="0" border="0" style="width:100%;max-width:600px;">
          <tr>
            <td align="center" style="padding:0 0 24px;">
              <img src="{{logoUrl}}" width="180" alt="Smarkitals Strategist LLP" style="display:block;margin:0 auto;max-width:180px;height:auto;border:0;outline:none;text-decoration:none;-ms-interpolation-mode:bicubic;" />
              <p style="margin:16px 0 0;font-size:10px;font-weight:600;letter-spacing:0.12em;text-transform:uppercase;color:#1F4D3F;font-family:Arial,Helvetica,sans-serif;">Smarkitals Strategist LLP</p>
              <p style="margin:4px 0 0;font-size:11px;line-height:1.4;color:#5F6368;font-family:Arial,Helvetica,sans-serif;">Secure Digital Engagement System</p>
              <div style="margin:14px auto 0;width:160px;height:1px;background-color:#E8E5DF;font-size:0;line-height:0;">&nbsp;</div>
            </td>
          </tr>
          <tr>
            <td align="center" style="padding:0 0 20px;">
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0">
                <tr>
                  <td align="center" style="background-color:#1F4D3F;border-radius:8px 8px 0 0;padding:22px 24px;">
                    <p style="margin:0;font-size:11px;font-weight:600;letter-spacing:0.14em;text-transform:uppercase;color:#F8F6F2;font-family:Arial,Helvetica,sans-serif;">Smarkitals Strategist LLP</p>
                    <p style="margin:8px 0 0;font-size:20px;font-weight:600;line-height:1.35;color:#F8F6F2;font-family:Georgia,'Times New Roman',serif;">GST consent required</p>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
          <tr>
            <td style="background-color:#FFFFFF;border:1px solid #E8E5DF;border-top:none;border-radius:0 0 8px 8px;padding:32px 28px;">
              <p style="margin:0 0 18px;font-size:16px;line-height:1.65;color:#1E1E1E;">Dear {{clientName}},</p>
              <p style="margin:0 0 18px;font-size:15px;line-height:1.7;color:#1E1E1E;">
                We request your formal consent to proceed with <strong>{{serviceName}}</strong>.
              </p>
              <p style="margin:0 0 8px;font-size:14px;line-height:1.65;color:#1E1E1E;">
                <strong>Engagement period:</strong> {{engagementPeriod}}
              </p>
              <p style="margin:0 0 24px;font-size:14px;line-height:1.65;color:#5F6368;">
                Please review your GST engagement letter and mandatory declarations on our secure portal, then complete OTP verification to record your acceptance.
              </p>
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0">
                <tr>
                  <td align="center" style="padding:8px 0 28px;">
                    <a href="{{consentLink}}" target="_blank" style="display:inline-block;background-color:#1F4D3F;color:#F8F6F2;font-family:Arial,Helvetica,sans-serif;font-size:15px;font-weight:600;text-decoration:none;padding:14px 32px;border-radius:6px;mso-padding-alt:0;">Review &amp; provide consent</a>
                  </td>
                </tr>
              </table>
              <p style="margin:0 0 10px;font-size:13px;line-height:1.55;color:#5F6368;">If the button does not work, copy this link into your browser:</p>
              <p style="margin:0 0 28px;word-break:break-all;font-family:Consolas,Monaco,monospace;font-size:12px;line-height:1.5;color:#1E1E1E;">{{consentLink}}</p>
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="border-top:1px solid #E8E5DF;">
                <tr>
                  <td style="padding:24px 0 0;">
                    <p style="margin:0 0 6px;font-size:13px;font-weight:600;color:#1E1E1E;">Regards</p>
                    <p style="margin:0;font-size:14px;line-height:1.6;color:#1E1E1E;">{{employeeName}}</p>
                    <p style="margin:4px 0 0;font-size:13px;line-height:1.5;color:#5F6368;">{{employeeDesignation}}</p>
                    <p style="margin:8px 0 0;font-size:13px;line-height:1.5;color:#5F6368;">
                      <a href="mailto:{{employeeEmail}}" style="color:#1F4D3F;text-decoration:none;">{{employeeEmail}}</a>
                      &nbsp;&middot;&nbsp;{{employeePhone}}
                    </p>
                  </td>
                </tr>
              </table>
              <p style="margin:28px 0 0;font-size:12px;line-height:1.55;color:#5F6368;">
                This link is personal to you. Do not forward it. If you did not expect this message, contact us at
                <a href="mailto:{{employeeEmail}}" style="color:#1F4D3F;text-decoration:none;">{{employeeEmail}}</a>.
              </p>
            </td>
          </tr>
          <tr>
            <td align="center" style="padding:20px 8px 0;font-family:Arial,Helvetica,sans-serif;font-size:11px;line-height:1.5;color:#5F6368;">
              &copy; {{currentYear}} Smarkitals Strategist LLP. All rights reserved.
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;

function escapeHtml(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function escapeAttr(value: string) {
  return escapeHtml(value).replace(/'/g, "&#39;");
}

function replacePlaceholders(template: string, data: ConsentEmailTemplateData) {
  const safe: Record<string, string> = {
    logoUrl: escapeAttr(data.logoUrl),
    clientName: escapeHtml(data.clientName),
    serviceName: escapeHtml(data.serviceName),
    financialYear: escapeHtml(data.financialYear),
    regime: escapeHtml(data.regime),
    engagementPeriod: escapeHtml(data.engagementPeriod ?? data.financialYear),
    consentLink: escapeAttr(data.consentLink),
    employeeName: escapeHtml(data.employeeName),
    employeeDesignation: escapeHtml(data.employeeDesignation),
    employeeEmail: escapeHtml(data.employeeEmail),
    employeePhone: escapeHtml(data.employeePhone),
    currentYear: escapeHtml(data.currentYear),
  };

  let out = template;
  for (const [key, value] of Object.entries(safe)) {
    out = out.replaceAll(`{{${key}}}`, value);
  }
  return out;
}

export function renderConsentEmailTemplate(data: ConsentEmailTemplateData) {
  const isGst = data.variant === "GST";
  const subject = `Consent Required — ${data.serviceName}`;
  const html = replacePlaceholders(isGst ? CONSENT_EMAIL_HTML_GST : CONSENT_EMAIL_HTML_ITR, data);

  const text = isGst
    ? [
        `Dear ${data.clientName},`,
        "",
        `We request your formal consent to proceed with ${data.serviceName}.`,
        "",
        `Engagement period: ${data.engagementPeriod ?? data.financialYear}`,
        "",
        `Review and provide consent: ${data.consentLink}`,
        "",
        "Your point of contact:",
        data.employeeName,
        data.employeeDesignation,
        `${data.employeeEmail} · ${data.employeePhone}`,
        "",
        `© ${data.currentYear} Smarkitals Strategist LLP`,
      ].join("\n")
    : [
        `Dear ${data.clientName},`,
        "",
        `We request your formal consent to proceed with ${data.serviceName} for financial year ${data.financialYear} under the ${data.regime}.`,
        "",
        `Review and provide consent: ${data.consentLink}`,
        "",
        "Your point of contact:",
        data.employeeName,
        data.employeeDesignation,
        `${data.employeeEmail} · ${data.employeePhone}`,
        "",
        `© ${data.currentYear} Smarkitals Strategist LLP`,
      ].join("\n");

  return { subject, html, text };
}
