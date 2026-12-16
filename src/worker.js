// Serves the static site from public/ and handles the contact form.
//
// POST /api/contact emails the message to CONTACT_TO through Cloudflare Email Routing.
// CONTACT_TO is a secret (never in this repository) and must be a verified destination
// address in Email Routing. CONTACT_FROM is an address on dragonclawgaming.com.

import { EmailMessage } from "cloudflare:email";

const LIMITS = { name: 100, email: 200, message: 4000 };
const MIN_FILL_MS = 3000; // a person takes longer than this to fill in the form

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === "/api/contact") {
      if (request.method !== "POST") return json({ error: "Method not allowed." }, 405);
      return contact(request, env);
    }
    return env.ASSETS.fetch(request);
  },
};

async function contact(request, env) {
  let body;
  try {
    body = await request.json();
  } catch {
    return json({ error: "Invalid request." }, 400);
  }
  const field = (k) => (typeof body[k] === "string" ? body[k].trim() : "");
  const name = field("name"), email = field("email"), message = field("message");

  // Bots: the hidden field is filled in, or the form was sent too fast. Pretend it worked.
  if (field("website") || !(Number(body.elapsed) >= MIN_FILL_MS)) return json({ ok: true });

  if (!name || !message) return json({ error: "Please add your name and a message." }, 400);
  if (!/^[^\s@<>"]+@[^\s@<>"]+\.[^\s@<>"]+$/.test(email)) return json({ error: "Please check your email address." }, 400);
  if (name.length > LIMITS.name || email.length > LIMITS.email || message.length > LIMITS.message)
    return json({ error: "That message is too long." }, 400);

  if (!env.MAILER || !env.CONTACT_TO || !env.CONTACT_FROM) {
    console.error("contact form is not configured");
    return json({ error: "The contact form isn't working right now. Please try again later." }, 503);
  }

  const text =
    `Name: ${name}\nEmail: ${email}\n` +
    `Sent: ${new Date().toISOString()}\nCountry: ${request.cf?.country ?? "unknown"}\n\n${message}\n`;
  const raw = mime({
    from: `Dragon Claw Gaming website <${env.CONTACT_FROM}>`,
    to: env.CONTACT_TO,
    replyTo: email,
    subject: `Website message from ${oneLine(name)}`,
    text,
    domain: env.CONTACT_FROM.split("@")[1],
  });

  try {
    await env.MAILER.send(new EmailMessage(env.CONTACT_FROM, env.CONTACT_TO, raw));
  } catch (err) {
    console.error("send failed", err && err.message);
    return json({ error: "Your message couldn't be sent. Please try again later." }, 502);
  }
  return json({ ok: true });
}

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json", "Cache-Control": "no-store" },
  });
}

// Strip line breaks so a value can't add email headers.
function oneLine(s) {
  return s.replace(/[\r\n]+/g, " ").slice(0, 100);
}

function b64(s) {
  const bytes = new TextEncoder().encode(s);
  let bin = "";
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin);
}

// RFC 2047 encoded header value, safe for any characters.
function encodeHeader(s) {
  return `=?UTF-8?B?${b64(s)}?=`;
}

function mime({ from, to, replyTo, subject, text, domain }) {
  const body = b64(text).replace(/.{76}/g, "$&\r\n");
  return [
    `From: ${from}`,
    `To: ${to}`,
    `Reply-To: ${oneLine(replyTo)}`,
    `Subject: ${encodeHeader(subject)}`,
    `Date: ${new Date().toUTCString()}`,
    `Message-ID: <${crypto.randomUUID()}@${domain}>`,
    "MIME-Version: 1.0",
    "Content-Type: text/plain; charset=utf-8",
    "Content-Transfer-Encoding: base64",
    "",
    body,
  ].join("\r\n");
}
