export const mailEnabled = () => Boolean(process.env.RESEND_API_KEY && process.env.MAIL_FROM);
export async function mail(to, subject, text) {
  if (!mailEnabled()) return;
  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: "Bearer " + process.env.RESEND_API_KEY, "Content-Type": "application/json" },
    body: JSON.stringify({ from: process.env.MAIL_FROM, to, subject, text }),
    signal: AbortSignal.timeout(8000),
  });
  if (!response.ok) throw new Error("Email delivery failed");
}
