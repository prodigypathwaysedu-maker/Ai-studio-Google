/**
 * Generates a signed PDF for each Prodigy Pathways LLC agreement
 * (Terms of Service, EULA, Privacy Policy, Return Policy) with the
 * student's electronic signature block at the end, and emails all four
 * PDFs as attachments to adrian@prodigypathways.com via Resend.
 *
 * Requires Netlify env var RESEND_API_KEY.
 * Called by the onboarding packet after the student signs all four forms.
 */
import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';
import legalDocs from './legalDocs.json' with { type: 'json' };

const RECIPIENT = 'adrian@prodigypathways.com';
const FROM = process.env.RESEND_FROM || 'Prodigy Pathways <onboarding@resend.dev>';

function sanitize(text) {
  return String(text || '')
    .replace(/[“”]/g, '"')
    .replace(/[‘’]/g, "'")
    .replace(/[–—]/g, '-')
    .replace(/…/g, '...')
    .replace(/[^\x20-\x7E\n]/g, '');
}

function wrap(text, font, size, maxWidth) {
  const words = sanitize(text).split(/\s+/).filter(Boolean);
  const lines = [];
  let line = '';
  for (const word of words) {
    const trial = line ? `${line} ${word}` : word;
    if (font.widthOfTextAtSize(trial, size) > maxWidth && line) {
      lines.push(line);
      line = word;
    } else {
      line = trial;
    }
  }
  if (line) lines.push(line);
  return lines;
}

async function buildPdf(doc, sig) {
  const pdf = await PDFDocument.create();
  const regular = await pdf.embedFont(StandardFonts.Helvetica);
  const bold = await pdf.embedFont(StandardFonts.HelveticaBold);
  const italic = await pdf.embedFont(StandardFonts.HelveticaOblique);
  const pageWidth = 612;
  const pageHeight = 792;
  const margin = 64;
  const maxWidth = pageWidth - margin * 2;
  let page = pdf.addPage([pageWidth, pageHeight]);
  let y = pageHeight - margin;

  const ensure = (needed) => {
    if (y - needed < margin) {
      page = pdf.addPage([pageWidth, pageHeight]);
      y = pageHeight - margin;
    }
  };
  const drawLines = (lines, font, size, leading, color = rgb(0.12, 0.16, 0.23)) => {
    for (const line of lines) {
      ensure(leading);
      page.drawText(line, { x: margin, y, size, font, color });
      y -= leading;
    }
  };

  // Header
  drawLines(['PRODIGY PATHWAYS LLC'], bold, 10, 14, rgb(0.05, 0.15, 0.35));
  drawLines([sanitize(doc.title)], bold, 20, 26);
  y -= 6;
  page.drawLine({
    start: { x: margin, y },
    end: { x: pageWidth - margin, y },
    thickness: 1.5,
    color: rgb(0.05, 0.15, 0.35),
  });
  y -= 22;

  // Body
  for (const paragraph of doc.paragraphs) {
    drawLines(wrap(paragraph, regular, 10.5, maxWidth), regular, 10.5, 15);
    y -= 8;
  }

  // Electronic signature block
  y -= 10;
  ensure(150);
  page.drawLine({
    start: { x: margin, y },
    end: { x: pageWidth - margin, y },
    thickness: 1,
    color: rgb(0.6, 0.65, 0.72),
  });
  y -= 24;
  drawLines(['ELECTRONIC SIGNATURE'], bold, 12, 17);
  y -= 4;
  drawLines(
    wrap(
      `By typing my name below, I acknowledge that I have read, understood, and agree to the ${doc.title} above. My typed name is my electronic signature and is legally binding.`,
      regular,
      10.5,
      maxWidth
    ),
    regular,
    10.5,
    15
  );
  y -= 14;
  drawLines([sanitize(sig.name)], italic, 18, 24, rgb(0.05, 0.15, 0.35));
  page.drawLine({
    start: { x: margin, y: y + 4 },
    end: { x: margin + 260, y: y + 4 },
    thickness: 0.75,
    color: rgb(0.4, 0.45, 0.52),
  });
  y -= 8;
  drawLines([`Signed by: ${sanitize(sig.name)}`], regular, 10.5, 15);
  drawLines([`Email: ${sanitize(sig.email)}`], regular, 10.5, 15);
  const when = sig.signedAt ? new Date(sig.signedAt) : new Date();
  drawLines(
    [
      `Date and time signed: ${when.toLocaleString('en-US', {
        timeZone: 'America/New_York',
        dateStyle: 'full',
        timeStyle: 'long',
      })}`,
    ],
    regular,
    10.5,
    15
  );
  drawLines(
    ['Signed electronically at prodigypathways.com during enrollment.'],
    regular,
    10.5,
    15
  );

  return Buffer.from(await pdf.save()).toString('base64');
}

export default async (req) => {
  if (req.method !== 'POST') {
    return new Response('Method not allowed', { status: 405 });
  }
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) {
    return new Response(JSON.stringify({ error: 'RESEND_API_KEY not set' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    });
  }
  let body;
  try {
    body = await req.json();
  } catch {
    return new Response('Bad request', { status: 400 });
  }
  const { studentName, studentEmail, course, signatures } = body || {};
  if (!studentName || !studentEmail || !signatures) {
    return new Response('Missing fields', { status: 400 });
  }

  const attachments = [];
  for (const doc of legalDocs) {
    const sig = signatures[doc.id];
    if (!sig || !sig.name) continue;
    const content = await buildPdf(doc, {
      name: sig.name,
      email: studentEmail,
      signedAt: sig.signedAt,
    });
    attachments.push({
      filename: `${doc.title} - Signed by ${sanitize(studentName)}.pdf`,
      content,
    });
  }
  if (!attachments.length) {
    return new Response('No signatures', { status: 400 });
  }

  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      from: FROM,
      to: [RECIPIENT],
      subject: `Signed agreements - ${studentName} (${course || 'Prodigy Pathways'})`,
      text: [
        `${studentName} (${studentEmail}) completed enrollment onboarding and electronically signed all four Prodigy Pathways LLC agreements.`,
        '',
        'Attached, one PDF per agreement, each with the electronic signature block at the end:',
        ...attachments.map((a) => `- ${a.filename}`),
      ].join('\n'),
      attachments,
    }),
  });
  const result = await res.json().catch(() => ({}));
  return new Response(JSON.stringify(result), {
    status: res.ok ? 200 : 502,
    headers: { 'Content-Type': 'application/json' },
  });
};
