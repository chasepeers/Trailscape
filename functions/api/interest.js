// POST /api/interest   { email, website } -> 201 { ok: true }
// Lānai coming-soon page: saves the address in interest_signups (migration 0008) and tells the admin by email.
// "website" is a hidden field that people leave empty; anything in it is a bot, which gets the normal answer.
// Answers ok only if the address was really saved or emailed, so no sign-up is lost silently.
import { json, readJson, bad, HttpError, sendEmail, notifyTo } from "../../lib/api.js";

const EMAIL_RE = /^[^\s@<>()",;]+@[^\s@<>()",;]+\.[a-z]{2,}$/i;

export async function onRequestPost({ request, env }) {
  const body = await readJson(request, 2_000);
  if (String(body.website || "").trim()) return json({ ok: true }, 201);
  const email = String(body.email || "").trim().toLowerCase();
  if (email.length > 200 || !EMAIL_RE.test(email)) throw bad("Please enter a full email address, like name@example.com");

  let saved = false, isNew = true;
  try {
    const r = await env.DB.prepare("INSERT INTO interest_signups (email, source) VALUES (?, 'lanai') ON CONFLICT(email, source) DO NOTHING").bind(email).run();
    saved = true; isNew = !!(r.meta && r.meta.changes);
  } catch (err) { console.error("interest_signups", err && err.message); }

  let mailed = false;
  if (isNew) {
    const sent = await sendEmail(env, { to: notifyTo(env), replyTo: email, subject: `Lānai: new sign-up ${email}`,
      text: `${email} registered interest in Lānai.\n\n${saved ? "Saved in the database (interest_signups)." : "NOT saved in the database: keep this email. Has migration 0008 been applied?"}` })
      .catch(err => { console.error("interest email", err); return {}; });
    mailed = !!sent.ok;
  }
  if (!saved && !mailed) throw new HttpError(503, "We couldn't save your email just now. Please try again in a few minutes.");
  return json({ ok: true }, 201);
}
