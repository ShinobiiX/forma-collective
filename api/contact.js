import crypto from 'node:crypto';

const MAX_BODY_BYTES = 24 * 1024; // 24 KB
const MIN_COMPLETION_MS = 1200;
const RATE_WINDOW_MS = 10 * 60 * 1000; // 10 minutes
const RATE_MAX_REQUESTS = 5;
const DUPLICATE_WINDOW_MS = 90 * 1000; // 90 seconds
const BREVO_TIMEOUT_MS = 10000; // 10 seconds

/**
 * In-memory stores for rate limiting and duplicate submission protection.
 * NOTE: In serverless deployments (such as Vercel), memory is scoped to each
 * individual runtime instance and is not globally distributed across cold
 * starts or concurrent instances. For distributed enforcement, pair this with
 * an external store (e.g. Redis) or platform-level rate limiting.
 */
const ipRateStore = new Map();
const recentSubmissionStore = new Map();

const ALLOWED_PAYLOAD_KEYS = new Set([
  'name',
  'email',
  'company',
  'projectType',
  'budget',
  'timeline',
  'message',
  'website',
  '_hp',
  'formLoadedAt',
]);

const FORBIDDEN_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

const ALLOWED_PROJECT_TYPES = new Set([
  'Brand Identity',
  'Visual Identity & Logo Design',
  'Packaging Design',
  'Brand Strategy',
  'Art Direction',
  'Creative Direction',
  'Website & Digital Design',
  'Other',
]);

const ALLOWED_BUDGETS = new Set([
  '',
  'Below ₦100,000',
  '₦100,000 – ₦300,000',
  '₦300,000 – ₦500,000',
  '₦500,000 – ₦1,000,000',
  'Above ₦1,000,000',
  'Not yet decided',
]);

const ALLOWED_TIMELINES = new Set([
  '',
  'Immediately',
  'Within 2–4 weeks',
  'Within 1–3 months',
  'Flexible',
]);

const EMAIL_REGEX =
  /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9-]+(?:\.[a-zA-Z0-9-]+)+$/;

function setSecurityHeaders(res) {
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Content-Security-Policy', "default-src 'none'; frame-ancestors 'none'");
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Cache-Control', 'no-store, max-age=0');
}

function sendJson(res, statusCode, payload) {
  if (res.headersSent) return;
  res.statusCode = statusCode;
  setSecurityHeaders(res);
  res.end(JSON.stringify(payload));
}

function stripHeaderControls(value) {
  return String(value ?? '')
    .replace(/[\r\n\u0000-\u001f\u007f]+/g, ' ')
    .trim();
}

function sanitizeMultiline(value) {
  return String(value ?? '')
    .replace(/\u0000/g, '')
    .replace(/\r\n/g, '\n')
    .trim();
}

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function getClientIp(req) {
  // Prefer Vercel-verified headers when deployed on Vercel
  const vercelIp = req.headers['x-vercel-forwarded-for'];
  if (typeof vercelIp === 'string' && vercelIp.trim()) {
    return vercelIp.split(',')[0].trim();
  }
  const realIp = req.headers['x-real-ip'];
  if (typeof realIp === 'string' && realIp.trim()) {
    return realIp.trim();
  }
  const xff = req.headers['x-forwarded-for'];
  if (typeof xff === 'string' && xff.trim()) {
    return xff.split(',')[0].trim();
  }
  return req.socket?.remoteAddress || 'unknown';
}

function pruneExpired(store, now, windowMs) {
  if (store.size < 250) return;
  for (const [key, entry] of store.entries()) {
    if (now - entry.windowStart > windowMs) {
      store.delete(key);
    }
  }
}

function checkRateLimit(ip, now) {
  pruneExpired(ipRateStore, now, RATE_WINDOW_MS);
  const existing = ipRateStore.get(ip);
  if (!existing || now - existing.windowStart > RATE_WINDOW_MS) {
    ipRateStore.set(ip, { count: 1, windowStart: now });
    return { allowed: true, retryAfterSec: 0 };
  }
  if (existing.count >= RATE_MAX_REQUESTS) {
    const retryAfterSec = Math.max(
      1,
      Math.ceil((RATE_WINDOW_MS - (now - existing.windowStart)) / 1000)
    );
    return { allowed: false, retryAfterSec };
  }
  existing.count += 1;
  return { allowed: true, retryAfterSec: 0 };
}

function isSameOriginRequest(req) {
  const origin = req.headers.origin;
  const referer = req.headers.referer;
  const host = req.headers['x-forwarded-host'] || req.headers.host;
  if (!host) return true;

  const requestHost = String(host).split(',')[0].trim().toLowerCase();
  const extraAllowed = (process.env.ALLOWED_ORIGINS || '')
    .split(',')
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);

  const checkSourceUrl = (rawUrl) => {
    try {
      const parsed = new URL(rawUrl);
      if (parsed.host.toLowerCase() === requestHost) return true;
      return extraAllowed.includes(parsed.origin.toLowerCase());
    } catch {
      return false;
    }
  };

  if (typeof origin === 'string' && origin.trim()) {
    return checkSourceUrl(origin);
  }
  if (typeof referer === 'string' && referer.trim()) {
    return checkSourceUrl(referer);
  }
  return true;
}

async function readJsonBody(req) {
  const declaredLength = Number(req.headers['content-length']);
  if (Number.isFinite(declaredLength) && declaredLength > MAX_BODY_BYTES) {
    const err = new Error('Payload too large');
    err.statusCode = 413;
    throw err;
  }

  if (req.body !== undefined && req.body !== null && !Buffer.isBuffer(req.body)) {
    if (typeof req.body === 'string') {
      if (Buffer.byteLength(req.body, 'utf8') > MAX_BODY_BYTES) {
        const err = new Error('Payload too large');
        err.statusCode = 413;
        throw err;
      }
      return JSON.parse(req.body);
    }
    if (typeof req.body === 'object') {
      const serialized = JSON.stringify(req.body);
      if (Buffer.byteLength(serialized, 'utf8') > MAX_BODY_BYTES) {
        const err = new Error('Payload too large');
        err.statusCode = 413;
        throw err;
      }
      return req.body;
    }
  }

  return new Promise((resolve, reject) => {
    const chunks = [];
    let totalBytes = 0;
    let settled = false;

    req.on('data', (chunk) => {
      if (settled) return;
      totalBytes += chunk.length;
      if (totalBytes > MAX_BODY_BYTES) {
        settled = true;
        const err = new Error('Payload too large');
        err.statusCode = 413;
        reject(err);
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });

    req.on('end', () => {
      if (settled) return;
      settled = true;
      const raw = Buffer.concat(chunks).toString('utf8').trim();
      if (!raw) {
        const err = new Error('Empty request body');
        err.statusCode = 400;
        reject(err);
        return;
      }
      try {
        resolve(JSON.parse(raw));
      } catch {
        const err = new Error('Invalid JSON payload');
        err.statusCode = 400;
        reject(err);
      }
    });

    req.on('error', () => {
      if (settled) return;
      settled = true;
      const err = new Error('Failed to read request body');
      err.statusCode = 400;
      reject(err);
    });
  });
}

function parseRecipients(rawRecipients) {
  const seen = new Set();
  const list = [];
  for (const part of String(rawRecipients || '').split(',')) {
    const addr = stripHeaderControls(part).toLowerCase();
    if (addr && EMAIL_REGEX.test(addr) && !seen.has(addr)) {
      seen.add(addr);
      list.push({ email: addr });
    }
  }
  return list;
}

function hasAbusivePatterns(message) {
  const urlMatches = message.match(/https?:\/\/|www\./gi);
  if (urlMatches && urlMatches.length > 5) return true;
  if (/(.)\1{24,}/.test(message)) return true;
  return false;
}

function validatePayloadShape(body) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return 'Invalid enquiry payload.';
  }

  for (const key of Object.keys(body)) {
    if (FORBIDDEN_KEYS.has(key) || !ALLOWED_PAYLOAD_KEYS.has(key)) {
      return 'Unexpected field in enquiry payload.';
    }
  }

  const stringFields = [
    'name',
    'email',
    'company',
    'projectType',
    'budget',
    'timeline',
    'message',
    'website',
    '_hp',
  ];
  for (const field of stringFields) {
    if (
      Object.prototype.hasOwnProperty.call(body, field) &&
      body[field] !== undefined &&
      body[field] !== null &&
      typeof body[field] !== 'string'
    ) {
      return `Invalid value type for ${field}.`;
    }
  }

  return null;
}

function buildEmailHtml({
  name,
  email,
  company,
  projectType,
  budget,
  timeline,
  message,
  submittedAt,
}) {
  const safeName = escapeHtml(name);
  const safeEmail = escapeHtml(email);
  const safeCompany = escapeHtml(company || 'Not specified');
  const safeType = escapeHtml(projectType);
  const safeBudget = escapeHtml(budget || 'Not specified');
  const safeTimeline = escapeHtml(timeline || 'Not specified');
  const safeMessage = escapeHtml(message).replace(/\n/g, '<br />');
  const safeTimestamp = escapeHtml(submittedAt);

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>New FORMA Collective Project Enquiry</title>
</head>
<body style="margin:0;padding:0;background-color:#F1EEE6;color:#171717;font-family:'Helvetica Neue',Helvetica,Arial,sans-serif;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#F1EEE6;padding:32px 16px;">
    <tr>
      <td align="center">
        <table role="presentation" width="640" cellspacing="0" cellpadding="0" style="max-width:640px;width:100%;background-color:#F8F6F0;border:1px solid #D9D0C1;">
          <tr>
            <td style="padding:28px 32px;border-bottom:1px solid #D9D0C1;">
              <p style="margin:0 0 8px 0;font-family:monospace;font-size:11px;letter-spacing:1.4px;text-transform:uppercase;color:#A83E32;">
                FORMA® COLLECTIVE — PROJECT ENQUIRY
              </p>
              <h1 style="margin:0;font-family:Georgia,'Times New Roman',serif;font-size:28px;font-weight:400;line-height:1.15;color:#171717;">
                New Project Enquiry from ${safeName}
              </h1>
            </td>
          </tr>

          <tr>
            <td style="padding:24px 32px;">
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="border-collapse:collapse;">
                <tr>
                  <td style="padding:10px 0;border-bottom:1px solid #E8E3D8;width:36%;font-family:monospace;font-size:11px;letter-spacing:1px;text-transform:uppercase;color:#595846;">Visitor Name</td>
                  <td style="padding:10px 0;border-bottom:1px solid #E8E3D8;font-size:15px;color:#171717;">${safeName}</td>
                </tr>
                <tr>
                  <td style="padding:10px 0;border-bottom:1px solid #E8E3D8;font-family:monospace;font-size:11px;letter-spacing:1px;text-transform:uppercase;color:#595846;">Email Address</td>
                  <td style="padding:10px 0;border-bottom:1px solid #E8E3D8;font-size:15px;color:#171717;">
                    <a href="mailto:${safeEmail}" style="color:#A83E32;text-decoration:underline;">${safeEmail}</a>
                  </td>
                </tr>
                <tr>
                  <td style="padding:10px 0;border-bottom:1px solid #E8E3D8;font-family:monospace;font-size:11px;letter-spacing:1px;text-transform:uppercase;color:#595846;">Company / Brand</td>
                  <td style="padding:10px 0;border-bottom:1px solid #E8E3D8;font-size:15px;color:#171717;">${safeCompany}</td>
                </tr>
                <tr>
                  <td style="padding:10px 0;border-bottom:1px solid #E8E3D8;font-family:monospace;font-size:11px;letter-spacing:1px;text-transform:uppercase;color:#595846;">Project Type</td>
                  <td style="padding:10px 0;border-bottom:1px solid #E8E3D8;font-size:15px;color:#171717;">${safeType}</td>
                </tr>
                <tr>
                  <td style="padding:10px 0;border-bottom:1px solid #E8E3D8;font-family:monospace;font-size:11px;letter-spacing:1px;text-transform:uppercase;color:#595846;">Budget Range</td>
                  <td style="padding:10px 0;border-bottom:1px solid #E8E3D8;font-size:15px;color:#171717;">${safeBudget}</td>
                </tr>
                <tr>
                  <td style="padding:10px 0;border-bottom:1px solid #E8E3D8;font-family:monospace;font-size:11px;letter-spacing:1px;text-transform:uppercase;color:#595846;">Timeline</td>
                  <td style="padding:10px 0;border-bottom:1px solid #E8E3D8;font-size:15px;color:#171717;">${safeTimeline}</td>
                </tr>
              </table>

              <div style="margin-top:24px;padding:20px;background-color:#F1EEE6;border-left:2px solid #A83E32;">
                <p style="margin:0 0 8px 0;font-family:monospace;font-size:11px;letter-spacing:1px;text-transform:uppercase;color:#595846;">
                  Project Message
                </p>
                <p style="margin:0;font-size:15px;line-height:1.65;color:#171717;">
                  ${safeMessage}
                </p>
              </div>
            </td>
          </tr>

          <tr>
            <td style="padding:18px 32px;border-top:1px solid #D9D0C1;background-color:#E8E3D8;">
              <p style="margin:0;font-family:monospace;font-size:11px;letter-spacing:0.8px;text-transform:uppercase;color:#595846;">
                Submitted ${safeTimestamp} · Reply directly to respond to ${safeName}
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

function buildEmailText({
  name,
  email,
  company,
  projectType,
  budget,
  timeline,
  message,
  submittedAt,
}) {
  return [
    'FORMA® COLLECTIVE — NEW PROJECT ENQUIRY',
    '========================================',
    `Visitor Name: ${name}`,
    `Email Address: ${email}`,
    `Company / Brand: ${company || 'Not specified'}`,
    `Project Type: ${projectType}`,
    `Budget Range: ${budget || 'Not specified'}`,
    `Timeline: ${timeline || 'Not specified'}`,
    `Submitted At: ${submittedAt}`,
    '',
    'Project Message:',
    '----------------',
    message,
  ].join('\n');
}

export default async function handler(req, res) {
  try {
    if (req.method !== 'POST') {
      res.setHeader('Allow', 'POST');
      return sendJson(res, 405, {
        ok: false,
        error: 'Method not allowed. Use POST.',
      });
    }

    if (!isSameOriginRequest(req)) {
      return sendJson(res, 403, {
        ok: false,
        error: 'Cross-origin requests are not permitted.',
      });
    }

    const contentType = String(req.headers['content-type'] || '').toLowerCase();
    if (!contentType.includes('application/json')) {
      return sendJson(res, 415, {
        ok: false,
        error: 'Content-Type must be application/json.',
      });
    }

    const now = Date.now();
    const clientIp = getClientIp(req);
    const rateCheck = checkRateLimit(clientIp, now);
    if (!rateCheck.allowed) {
      res.setHeader('Retry-After', String(rateCheck.retryAfterSec));
      return sendJson(res, 429, {
        ok: false,
        error: 'Too many enquiries sent recently. Please wait a few minutes and try again.',
      });
    }

    let body;
    try {
      body = await readJsonBody(req);
    } catch (err) {
      return sendJson(res, err.statusCode || 400, {
        ok: false,
        error: err.statusCode === 413 ? 'Submission is too large.' : 'Invalid request payload.',
      });
    }

    const shapeError = validatePayloadShape(body);
    if (shapeError) {
      return sendJson(res, 400, { ok: false, error: shapeError });
    }

    // Spam protection: honeypot
    const honeypot = stripHeaderControls(body.website || body._hp || '');
    if (honeypot.length > 0) {
      return sendJson(res, 400, {
        ok: false,
        error: 'Unable to process enquiry. Please try again.',
      });
    }

    // Spam protection: minimum completion time (~1,200 ms)
    const formLoadedAt = Number(body.formLoadedAt);
    if (!Number.isFinite(formLoadedAt) || now - formLoadedAt < MIN_COMPLETION_MS) {
      return sendJson(res, 400, {
        ok: false,
        error: 'Please take a moment to complete the form before submitting.',
      });
    }

    // Extract and sanitize fields
    const name = stripHeaderControls(body.name);
    const email = stripHeaderControls(body.email).toLowerCase();
    const company = stripHeaderControls(body.company || '');
    const projectType = stripHeaderControls(body.projectType);
    const budget = stripHeaderControls(body.budget || '');
    const timeline = stripHeaderControls(body.timeline || '');
    const message = sanitizeMultiline(body.message);

    // Field validation
    const fieldErrors = {};
    if (!name || name.length < 2) {
      fieldErrors.name = 'Please enter your full name.';
    } else if (name.length > 120) {
      fieldErrors.name = 'Full name must be 120 characters or fewer.';
    }

    if (!email || !EMAIL_REGEX.test(email) || email.length > 254) {
      fieldErrors.email = 'Please enter a valid email address.';
    }

    if (company.length > 160) {
      fieldErrors.company = 'Company or brand name must be 160 characters or fewer.';
    }

    if (!projectType || !ALLOWED_PROJECT_TYPES.has(projectType)) {
      fieldErrors.projectType = 'Please select a valid project type.';
    }

    if (budget && !ALLOWED_BUDGETS.has(budget)) {
      fieldErrors.budget = 'Please select a valid budget range.';
    }

    if (timeline && !ALLOWED_TIMELINES.has(timeline)) {
      fieldErrors.timeline = 'Please select a valid timeline.';
    }

    if (!message || message.length < 10) {
      fieldErrors.message =
        'Please share a few details about your project (at least 10 characters).';
    } else if (message.length > 4000) {
      fieldErrors.message = 'Project message must be 4,000 characters or fewer.';
    } else if (hasAbusivePatterns(message)) {
      fieldErrors.message =
        'Your message contains unsupported patterns. Please edit and retry.';
    }

    if (Object.keys(fieldErrors).length > 0) {
      return sendJson(res, 400, {
        ok: false,
        error: 'Please review the highlighted fields and try again.',
        fieldErrors,
      });
    }

    // Duplicate submission protection
    pruneExpired(recentSubmissionStore, now, DUPLICATE_WINDOW_MS);
    const normalizedMessage = message.replace(/\s+/g, ' ');
    const fingerprint = crypto
      .createHash('sha256')
      .update(`${email}|${projectType}|${normalizedMessage}`)
      .digest('hex');

    const prior = recentSubmissionStore.get(fingerprint);
    if (prior && now - prior.windowStart < DUPLICATE_WINDOW_MS) {
      return sendJson(res, 409, {
        ok: false,
        error: 'This enquiry was already submitted moments ago. We will be in touch soon.',
      });
    }

    // Validate Brevo server configuration
    const apiKey = (process.env.BREVO_API_KEY || '').trim();
    const senderEmail = stripHeaderControls(process.env.BREVO_SENDER_EMAIL || '').toLowerCase();
    const senderName = stripHeaderControls(process.env.BREVO_SENDER_NAME || 'FORMA Collective');
    const recipients = parseRecipients(process.env.CONTACT_RECIPIENTS || '');

    if (!apiKey || !EMAIL_REGEX.test(senderEmail) || recipients.length === 0) {
      console.error('[contact-api] Missing or invalid Brevo environment configuration.');
      return sendJson(res, 500, {
        ok: false,
        error:
          'Our enquiry service is not configured yet. Please reach out directly by email while we finish setup.',
      });
    }

    const submittedAt = new Date().toISOString().replace('T', ' ').slice(0, 19) + ' UTC';
    const subject = stripHeaderControls(`New FORMA Collective Project Enquiry — ${name}`);

    const brevoPayload = {
      sender: {
        name: senderName || 'FORMA Collective',
        email: senderEmail,
      },
      to: recipients,
      replyTo: {
        email,
        name,
      },
      subject,
      htmlContent: buildEmailHtml({
        name,
        email,
        company,
        projectType,
        budget,
        timeline,
        message,
        submittedAt,
      }),
      textContent: buildEmailText({
        name,
        email,
        company,
        projectType,
        budget,
        timeline,
        message,
        submittedAt,
      }),
    };

    try {
      const brevoRes = await fetch('https://api.brevo.com/v3/smtp/email', {
        method: 'POST',
        headers: {
          accept: 'application/json',
          'content-type': 'application/json',
          'api-key': apiKey,
        },
        body: JSON.stringify(brevoPayload),
        signal: AbortSignal.timeout(BREVO_TIMEOUT_MS),
      });

      if (!brevoRes.ok) {
        console.error('[contact-api] Brevo rejected delivery with status:', brevoRes.status);
        return sendJson(res, 502, {
          ok: false,
          error: 'We could not deliver your enquiry right now. Please try again shortly.',
        });
      }

      recentSubmissionStore.set(fingerprint, { windowStart: now });

      return sendJson(res, 200, {
        ok: true,
        message: "Your enquiry has been received. We'll be in touch soon.",
      });
    } catch (err) {
      const reason = err?.name === 'TimeoutError' ? 'timeout' : 'network error';
      console.error('[contact-api] Brevo delivery failure:', reason);
      return sendJson(res, 502, {
        ok: false,
        error: 'Unable to reach our mail service right now. Please try again shortly.',
      });
    }
  } catch (unexpectedErr) {
    console.error('[contact-api] Unexpected error:', unexpectedErr?.name || 'Error');
    return sendJson(res, 500, {
      ok: false,
      error: 'An unexpected error occurred while processing your enquiry.',
    });
  }
}
