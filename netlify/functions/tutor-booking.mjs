/**
 * Tutor session booking.
 * Actions: availability (booked slots for a tutor on a date),
 * book (create booking, email Adrian), cancel, mine (student's bookings).
 * Uses SUPABASE_SERVICE_ROLE_KEY; emails via RESEND_API_KEY.
 */
const SUPABASE_URL = 'https://yygvyhxeooerxotgdaoo.supabase.co';
const TUTORS = ['Adrian Linton', 'Andrew Schraeder', 'Michael Poiresta', 'Kirk Lindell'];
const SESSION_TYPES = {
  initial_phone: 'Initial Phone Call — Onboarding & Assessment',
  video: 'Video Tutoring Session',
};

function sbHeaders(key) {
  return { apikey: key, Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' };
}

async function sbFetch(key, path, options = {}) {
  const res = await fetch(`${SUPABASE_URL}/rest/v1/${path}`, {
    ...options,
    headers: { ...sbHeaders(key), ...(options.headers || {}) },
  });
  const text = await res.text();
  let json = null;
  try { json = JSON.parse(text); } catch { /* ignore */ }
  return { ok: res.ok, status: res.status, json };
}

async function emailAdrian(subject, text) {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) return;
  await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      from: process.env.RESEND_FROM || 'Prodigy Pathways <onboarding@resend.dev>',
      to: ['adrian@prodigypathways.com'],
      subject,
      text,
    }),
  }).catch(() => {});
}

function fmtET(iso) {
  return new Date(iso).toLocaleString('en-US', {
    timeZone: 'America/New_York', dateStyle: 'full', timeStyle: 'short',
  }) + ' ET';
}

export default async (req) => {
  if (req.method !== 'POST') return new Response('Method not allowed', { status: 405 });
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!key) {
    return new Response(JSON.stringify({ error: 'Booking not configured yet' }), {
      status: 500, headers: { 'Content-Type': 'application/json' },
    });
  }
  let body;
  try { body = await req.json(); } catch { return new Response('Bad request', { status: 400 }); }
  const json = (obj, status = 200) =>
    new Response(JSON.stringify(obj), { status, headers: { 'Content-Type': 'application/json' } });

  if (body.action === 'availability') {
    const { tutor, date } = body; // date: YYYY-MM-DD (ET)
    if (!TUTORS.includes(tutor) || !/^\d{4}-\d{2}-\d{2}$/.test(date || '')) {
      return json({ error: 'Invalid tutor or date' }, 400);
    }
    const start = `${date}T00:00:00-05:00`;
    const end = `${date}T23:59:59-05:00`;
    const q = `tutor_bookings?select=starts_at,ends_at&tutor_name=eq.${encodeURIComponent(tutor)}&status=eq.booked&starts_at=gte.${encodeURIComponent(start)}&starts_at=lte.${encodeURIComponent(end)}`;
    const r = await sbFetch(key, q);
    if (!r.ok) return json({ error: 'Could not load availability' }, 502);
    return json({ booked: r.json });
  }

  if (body.action === 'mine') {
    const email = String(body.email || '').trim().toLowerCase();
    if (!email) return json({ error: 'Missing email' }, 400);
    const q = `tutor_bookings?select=*&student_email=eq.${encodeURIComponent(email)}&order=starts_at.asc&limit=50`;
    const r = await sbFetch(key, q);
    if (!r.ok) return json({ error: 'Could not load bookings' }, 502);
    return json({ bookings: r.json });
  }

  if (body.action === 'book') {
    const { studentName, studentEmail, tutor, sessionType, duration, startsAt, topic } = body;
    if (!studentName || !studentEmail || !TUTORS.includes(tutor) ||
        !SESSION_TYPES[sessionType] || ![30, 45, 60].includes(duration) || !startsAt) {
      return json({ error: 'Missing or invalid booking details' }, 400);
    }
    const start = new Date(startsAt);
    const end = new Date(start.getTime() + duration * 60000);
    if (Number.isNaN(start.getTime()) || start.getTime() < Date.now() - 60000) {
      return json({ error: 'That time has already passed' }, 400);
    }
    // Overlap check for this tutor
    const q = `tutor_bookings?select=id&tutor_name=eq.${encodeURIComponent(tutor)}&status=eq.booked&starts_at=lt.${encodeURIComponent(end.toISOString())}&ends_at=gt.${encodeURIComponent(start.toISOString())}`;
    const clash = await sbFetch(key, q);
    if (!clash.ok) return json({ error: 'Could not check availability' }, 502);
    if (clash.json.length > 0) {
      return json({ error: 'That time was just booked. Please pick another slot.' }, 409);
    }
    const row = {
      student_name: studentName,
      student_email: String(studentEmail).trim().toLowerCase(),
      tutor_name: tutor,
      session_type: sessionType,
      duration_minutes: duration,
      starts_at: start.toISOString(),
      ends_at: end.toISOString(),
      topic: topic || null,
      status: 'booked',
    };
    const ins = await sbFetch(key, 'tutor_bookings', {
      method: 'POST',
      headers: { Prefer: 'return=representation' },
      body: JSON.stringify(row),
    });
    if (!ins.ok) return json({ error: 'Could not save booking' }, 502);
    await emailAdrian(
      `Tutor session booked — ${studentName} with ${tutor}`,
      [
        `${studentName} (${studentEmail}) booked a tutor session.`,
        '',
        `Type: ${SESSION_TYPES[sessionType]}`,
        `Tutor: ${tutor}`,
        `When: ${fmtET(start.toISOString())}`,
        `Length: ${duration} minutes`,
        topic ? `Topic: ${topic}` : '',
      ].filter(Boolean).join('\n')
    );
    return json({ booking: ins.json[0] });
  }

  if (body.action === 'cancel') {
    const { id, email } = body;
    if (!id || !email) return json({ error: 'Missing booking id' }, 400);
    const q = `tutor_bookings?id=eq.${encodeURIComponent(id)}&student_email=eq.${encodeURIComponent(String(email).trim().toLowerCase())}`;
    const r = await sbFetch(key, q, {
      method: 'PATCH',
      headers: { Prefer: 'return=representation' },
      body: JSON.stringify({ status: 'cancelled' }),
    });
    if (!r.ok || !r.json?.length) return json({ error: 'Booking not found' }, 404);
    const b = r.json[0];
    await emailAdrian(
      `Tutor session cancelled — ${b.student_name} with ${b.tutor_name}`,
      `${b.student_name} (${b.student_email}) cancelled their ${SESSION_TYPES[b.session_type] || b.session_type} with ${b.tutor_name} scheduled for ${fmtET(b.starts_at)}.`
    );
    return json({ booking: b });
  }

  return json({ error: 'Unknown action' }, 400);
};
