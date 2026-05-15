export type OtpEmailTemplateData = {
  clientName: string;
  otpCode: string;
  expiryMinutes: number;
};

function escapeHtml(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export function renderOtpEmailTemplate(data: OtpEmailTemplateData) {
  const subject = "Your Smarkitals verification code";

  const html = `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta http-equiv="Content-Type" content="text/html; charset=UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
</head>
<body style="margin:0;padding:0;background-color:#F8F6F2;font-family:Arial,Helvetica,sans-serif;color:#1E1E1E;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color:#F8F6F2;">
    <tr>
      <td align="center" style="padding:32px 16px;">
        <table role="presentation" width="480" cellspacing="0" cellpadding="0" border="0" style="width:100%;max-width:480px;">
          <tr>
            <td style="background:#FFFFFF;border:1px solid #E8E5DF;border-radius:8px;padding:28px 24px;">
              <p style="margin:0 0 8px;font-size:11px;font-weight:600;letter-spacing:0.12em;text-transform:uppercase;color:#1F4D3F;">
                Smarkitals Strategist LLP
              </p>
              <h1 style="margin:0 0 16px;font-size:20px;font-weight:600;line-height:1.35;color:#1E1E1E;font-family:Georgia,'Times New Roman',serif;">
                Verification code
              </h1>
              <p style="margin:0 0 20px;font-size:14px;line-height:1.6;color:#1E1E1E;">
                Dear ${escapeHtml(data.clientName)},
              </p>
              <p style="margin:0 0 24px;font-size:14px;line-height:1.6;color:#5F6368;">
                Use this one-time code to authorise your engagement on the secure consent portal:
              </p>
              <p style="margin:0 0 24px;text-align:center;font-family:Consolas,Monaco,monospace;font-size:32px;font-weight:700;letter-spacing:0.2em;color:#1F4D3F;">
                ${escapeHtml(data.otpCode)}
              </p>
              <p style="margin:0;font-size:13px;line-height:1.55;color:#5F6368;">
                This code expires in <strong>${data.expiryMinutes} minutes</strong>. Do not share it with anyone.
                If you did not request this code, contact <a href="mailto:consent@smarkitals.in" style="color:#1F4D3F;">consent@smarkitals.in</a>.
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>
  `.trim();

  const text = [
    `Dear ${data.clientName},`,
    "",
    `Your Smarkitals verification code is: ${data.otpCode}`,
    "",
    `This code expires in ${data.expiryMinutes} minutes. Do not share it.`,
    "",
    "— Smarkitals Strategist LLP",
  ].join("\n");

  return { subject, html, text };
}
