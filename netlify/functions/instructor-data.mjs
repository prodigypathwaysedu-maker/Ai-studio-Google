/**
 * Instructor dashboard data: enrollments, onboarding packets, and student
 * progress from Supabase. Protected by an instructor passcode.
 *
 * Requires Netlify env vars:
 *   SUPABASE_SERVICE_ROLE_KEY  (Supabase > Project Settings > API Keys)
 *   INSTRUCTOR_CODE            (a passcode Adrian chooses)
 */
const SUPABASE_URL = 'https://yygvyhxeooerxotgdaoo.supabase.co';

async function fetchTable(table, key, query) {
  const res = await fetch(`${SUPABASE_URL}/rest/v1/${table}?${query}`, {
    headers: { apikey: key, Authorization: `Bearer ${key}` },
  });
  if (!res.ok) throw new Error(`${table}: ${res.status}`);
  return res.json();
}

export default async (req) => {
  if (req.method !== 'POST') {
    return new Response('Method not allowed', { status: 405 });
  }
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const instructorCode = process.env.INSTRUCTOR_CODE;
  if (!serviceKey || !instructorCode) {
    return new Response(
      JSON.stringify({ error: 'Instructor dashboard not configured yet' }),
      { status: 500, headers: { 'Content-Type': 'application/json' } }
    );
  }
  let body;
  try {
    body = await req.json();
  } catch {
    return new Response('Bad request', { status: 400 });
  }
  if (!body || body.code !== instructorCode) {
    return new Response(JSON.stringify({ error: 'Wrong instructor code' }), {
      status: 401,
      headers: { 'Content-Type': 'application/json' },
    });
  }
  // Update a student's category: status, assigned tutor, tags
  if (body.action === 'update_meta') {
    const email = String(body.email || '').trim().toLowerCase();
    if (!email) {
      return new Response(JSON.stringify({ error: 'Missing email' }), {
        status: 400, headers: { 'Content-Type': 'application/json' },
      });
    }
    const row = {
      email,
      status: body.status || null,
      assigned_tutor: body.assigned_tutor || null,
      tags: body.tags || null,
      updated_at: new Date().toISOString(),
    };
    const res = await fetch(`${SUPABASE_URL}/rest/v1/student_meta?on_conflict=email`, {
      method: 'POST',
      headers: {
        apikey: serviceKey,
        Authorization: `Bearer ${serviceKey}`,
        'Content-Type': 'application/json',
        Prefer: 'return=representation,resolution=merge-duplicates',
      },
      body: JSON.stringify(row),
    });
    const json = await res.json().catch(() => ({}));
    return new Response(JSON.stringify(res.ok ? { meta: json[0] } : { error: 'Could not save category' }), {
      status: res.ok ? 200 : 502,
      headers: { 'Content-Type': 'application/json' },
    });
  }
  try {
    const [enrollments, onboarding, progress, bookings, meta, logins] = await Promise.all([
      fetchTable('enrollments', serviceKey, 'select=*&order=created_at.desc&limit=500'),
      fetchTable('student_onboarding', serviceKey, 'select=*&order=created_at.desc&limit=500'),
      fetchTable('student_progress', serviceKey, 'select=*&order=updated_at.desc&limit=500'),
      fetchTable('tutor_bookings', serviceKey, 'select=*&order=starts_at.asc&limit=500').catch(() => []),
      fetchTable('student_meta', serviceKey, 'select=*&limit=500').catch(() => []),
      fetchTable('login_activity', serviceKey, 'select=*&order=logged_in_at.desc&limit=1000').catch(() => []),
    ]);
    return new Response(JSON.stringify({ enrollments, onboarding, progress, bookings, meta, logins }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  } catch (err) {
    return new Response(JSON.stringify({ error: String(err) }), {
      status: 502,
      headers: { 'Content-Type': 'application/json' },
    });
  }
};
