import { Resend } from "resend";

function escapeHtml(value) {
  return String(value || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function emailLayout({ title, message, otp, expiryMinutes, warning }) {
  const appName = escapeHtml(process.env.APP_NAME || "WoodCraft");
  return `
<!doctype html>
<html>
  <body style="margin:0;background:#FAF8F3;font-family:Arial,sans-serif;color:#292521;">
    <div style="max-width:560px;margin:auto;padding:40px 20px;">
      <div style="background:#493326;border-radius:16px 16px 0 0;padding:24px;text-align:center;">
        <div style="font-size:22px;font-weight:bold;letter-spacing:1px;color:#fff;">
          WOOD<span style="color:#D8C3A5;">CRAFT</span>
        </div>
      </div>
      <div style="background:#fff;border:1px solid #E7DFCf;border-top:0;border-radius:0 0 16px 16px;padding:36px;">
        <h1 style="margin:0;font-size:26px;color:#493326;">${escapeHtml(title)}</h1>
        <p style="margin-top:16px;line-height:1.7;color:#81796F;">${escapeHtml(message)}</p>
        <div style="margin:28px 0;padding:20px;border-radius:12px;background:#F2EAD9;text-align:center;">
          <div style="font-size:34px;font-weight:bold;letter-spacing:10px;color:#493326;">${escapeHtml(otp)}</div>
        </div>
        <p style="margin:0;line-height:1.7;color:#81796F;">This code expires in ${expiryMinutes} minutes.</p>
        <p style="margin-top:16px;padding:12px;border-left:3px solid #B58A50;line-height:1.6;font-size:13px;color:#81796F;">${escapeHtml(warning)}</p>
        <p style="margin:28px 0 0;font-size:12px;color:#81796F;">${appName} Security</p>
      </div>
    </div>
  </body>
</html>`;
}

export async function sendPasswordResetOtpEmail({ email, otp }) {
  if (!process.env.RESEND_API_KEY || !process.env.EMAIL_FROM) {
    return { delivered: false, reason: "Email provider is not configured." };
  }

  try {
    const resend = new Resend(process.env.RESEND_API_KEY);
    const expiryMinutes = Number(process.env.OTP_EXPIRY_MINUTES) || 10;
    const appName = process.env.APP_NAME || "WoodCraft";
    const result = await resend.emails.send({
      from: process.env.EMAIL_FROM,
      to: [email],
      subject: `${appName} password reset code`,
      html: emailLayout({
        title: "Reset your WoodCraft password",
        message: "Use this one-time code to set a new password.",
        otp,
        expiryMinutes,
        warning: "If you did not request this code, you can safely ignore this email. Never share the code.",
      }),
    });
    if (result.error) return { delivered: false, reason: "Email provider rejected the request." };
    return { delivered: true, id: result.data?.id || null };
  } catch {
    return { delivered: false, reason: "Email provider request failed." };
  }
}
