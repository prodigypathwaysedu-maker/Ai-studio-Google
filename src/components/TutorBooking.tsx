/**
 * Book a tutor session: initial phone call (onboarding & assessment) for
 * new students, or video tutoring sessions. Tutors available Mon–Fri
 * 9am–6pm ET, 30/45/60 minutes. Bookings saved via Netlify function.
 */
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ChevronLeft } from 'lucide-react';

export const TUTORS = ['Adrian Linton', 'Andrew Schraeder', 'Michael Poiresta', 'Kirk Lindell'];

const SESSION_TYPES = [
  {
    id: 'initial_phone',
    label: 'Initial Phone Call',
    detail: 'Onboarding & assessment — start here if you are a new student.',
  },
  {
    id: 'video',
    label: 'Video Tutoring Session',
    detail: 'One-on-one video session with your tutor after your initial call.',
  },
] as const;

interface Booking {
  id: string;
  tutor_name: string;
  session_type: string;
  duration_minutes: number;
  starts_at: string;
  topic: string | null;
  status: string;
}

function etDateString(d: Date): string {
  return d.toLocaleDateString('en-CA', { timeZone: 'America/New_York' });
}

/** Next 14 weekdays (Mon–Fri) as ET date strings. */
function upcomingWeekdays(): Array<{ date: string; label: string }> {
  const out: Array<{ date: string; label: string }> = [];
  const now = new Date();
  for (let i = 0; out.length < 14 && i < 30; i++) {
    const d = new Date(now.getTime() + i * 86400000);
    const dow = new Date(
      d.toLocaleString('en-US', { timeZone: 'America/New_York' })
    ).getDay();
    if (dow === 0 || dow === 6) continue;
    out.push({
      date: etDateString(d),
      label: d.toLocaleDateString('en-US', {
        timeZone: 'America/New_York',
        weekday: 'short',
        month: 'short',
        day: 'numeric',
      }),
    });
  }
  return out;
}

/** Slot start times (ET wall clock) for a date + duration, as ISO instants. */
function slotsFor(date: string, duration: number): Array<{ iso: string; label: string }> {
  const slots: Array<{ iso: string; label: string }> = [];
  // Determine ET offset for this date by probing noon UTC.
  const probe = new Date(`${date}T12:00:00Z`);
  const etHour = Number(
    probe.toLocaleString('en-US', { timeZone: 'America/New_York', hour: 'numeric', hour12: false })
  );
  const offsetHours = 12 - etHour; // EST=5, EDT=4
  for (let mins = 9 * 60; mins + duration <= 18 * 60; mins += 30) {
    const h = Math.floor(mins / 60);
    const m = mins % 60;
    const utc = new Date(Date.UTC(
      Number(date.slice(0, 4)), Number(date.slice(5, 7)) - 1, Number(date.slice(8, 10)),
      h + offsetHours, m
    ));
    if (utc.getTime() < Date.now() + 30 * 60000) continue;
    const label = utc.toLocaleTimeString('en-US', {
      timeZone: 'America/New_York', hour: 'numeric', minute: '2-digit',
    });
    slots.push({ iso: utc.toISOString(), label });
  }
  return slots;
}

async function api(payload: Record<string, unknown>) {
  const res = await fetch('/.netlify/functions/tutor-booking', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(json.error || 'Something went wrong. Please try again.');
  return json;
}

export function TutorBooking({
  studentName,
  studentEmail,
  onBack,
}: {
  studentName: string;
  studentEmail: string;
  onBack: () => void;
}) {
  const [sessionType, setSessionType] = useState<string>('initial_phone');
  const [tutor, setTutor] = useState(TUTORS[0]);
  const [duration, setDuration] = useState(30);
  const days = useMemo(upcomingWeekdays, []);
  const [date, setDate] = useState(days[0]?.date || '');
  const [booked, setBooked] = useState<Array<{ starts_at: string; ends_at: string }>>([]);
  const [slot, setSlot] = useState<string | null>(null);
  const [topic, setTopic] = useState('');
  const [mine, setMine] = useState<Booking[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const loadMine = useCallback(async () => {
    try {
      const r = await api({ action: 'mine', email: studentEmail });
      setMine((r.bookings || []).filter((b: Booking) => b.status === 'booked'));
    } catch {
      /* non-blocking */
    }
  }, [studentEmail]);

  useEffect(() => { void loadMine(); }, [loadMine]);

  useEffect(() => {
    setSlot(null);
    if (!date) return;
    api({ action: 'availability', tutor, date })
      .then((r) => setBooked(r.booked || []))
      .catch(() => setBooked([]));
  }, [tutor, date]);

  const slots = useMemo(() => {
    if (!date) return [];
    return slotsFor(date, duration).map((s) => {
      const start = new Date(s.iso).getTime();
      const end = start + duration * 60000;
      const taken = booked.some(
        (b) => start < new Date(b.ends_at).getTime() && end > new Date(b.starts_at).getTime()
      );
      return { ...s, taken };
    });
  }, [date, duration, booked]);

  async function book() {
    if (!slot) return;
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      await api({
        action: 'book',
        studentName,
        studentEmail,
        tutor,
        sessionType,
        duration,
        startsAt: slot,
        topic: topic.trim() || undefined,
      });
      const when = new Date(slot).toLocaleString('en-US', {
        timeZone: 'America/New_York', dateStyle: 'full', timeStyle: 'short',
      });
      setNotice(
        `Booked: ${SESSION_TYPES.find((t) => t.id === sessionType)?.label} with ${tutor} on ${when} ET (${duration} minutes).`
      );
      setSlot(null);
      setTopic('');
      const r = await api({ action: 'availability', tutor, date });
      setBooked(r.booked || []);
      await loadMine();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not book. Please try again.');
    } finally {
      setBusy(false);
    }
  }

  async function cancel(id: string) {
    setBusy(true);
    setError(null);
    try {
      await api({ action: 'cancel', id, email: studentEmail });
      await loadMine();
      const r = await api({ action: 'availability', tutor, date });
      setBooked(r.booked || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not cancel.');
    } finally {
      setBusy(false);
    }
  }

  const btnCls = (active: boolean) =>
    `px-3.5 py-2 text-sm font-semibold rounded-lg border cursor-pointer ${
      active
        ? 'bg-blue-900 text-white border-blue-900'
        : 'bg-white text-slate-800 border-slate-300 hover:bg-slate-50'
    }`;

  return (
    <div className="max-w-3xl mx-auto px-6 py-10">
      <button type="button" onClick={onBack} className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-slate-900 cursor-pointer mb-4">
        <ChevronLeft className="w-4 h-4" /> Back to dashboard
      </button>
      <h1 className="font-display text-3xl sm:text-4xl font-bold text-slate-900">Book a Tutor Session</h1>
      <p className="text-sm text-slate-600 mt-2">
        Tutors are available Monday–Friday, 9am–6pm Eastern. New students: start with the
        initial phone call for onboarding and assessment, then book video sessions after.
      </p>

      {notice && (
        <p className="mt-6 text-sm font-semibold text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-lg px-4 py-3">{notice}</p>
      )}
      {error && (
        <p role="alert" className="mt-6 text-sm font-semibold text-red-700 bg-red-50 border border-red-200 rounded-lg px-4 py-3">{error}</p>
      )}

      <h2 className="text-sm font-bold text-slate-900 mt-8 mb-3">1. Session type</h2>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {SESSION_TYPES.map((t) => (
          <button key={t.id} type="button" onClick={() => setSessionType(t.id)}
            className={`text-left p-4 rounded-xl border cursor-pointer ${sessionType === t.id ? 'border-blue-900 bg-blue-50' : 'border-slate-200 bg-white hover:bg-slate-50'}`}>
            <p className="text-sm font-semibold text-slate-900">{t.label}</p>
            <p className="text-xs text-slate-600 mt-1">{t.detail}</p>
          </button>
        ))}
      </div>

      <h2 className="text-sm font-bold text-slate-900 mt-8 mb-3">2. Tutor</h2>
      <div className="flex flex-wrap gap-2">
        {TUTORS.map((t) => (
          <button key={t} type="button" onClick={() => setTutor(t)} className={btnCls(tutor === t)}>{t}</button>
        ))}
      </div>

      <h2 className="text-sm font-bold text-slate-900 mt-8 mb-3">3. Session length</h2>
      <div className="flex flex-wrap gap-2">
        {[30, 45, 60].map((d) => (
          <button key={d} type="button" onClick={() => setDuration(d)} className={btnCls(duration === d)}>{d} minutes</button>
        ))}
      </div>

      <h2 className="text-sm font-bold text-slate-900 mt-8 mb-3">4. Day</h2>
      <div className="flex flex-wrap gap-2">
        {days.map((d) => (
          <button key={d.date} type="button" onClick={() => setDate(d.date)} className={btnCls(date === d.date)}>{d.label}</button>
        ))}
      </div>

      <h2 className="text-sm font-bold text-slate-900 mt-8 mb-3">5. Time (Eastern)</h2>
      {slots.length === 0 ? (
        <p className="text-sm text-slate-600">No times left that day — pick another day.</p>
      ) : (
        <div className="flex flex-wrap gap-2">
          {slots.map((s) => (
            <button key={s.iso} type="button" disabled={s.taken} onClick={() => setSlot(s.iso)}
              className={`${btnCls(slot === s.iso)} ${s.taken ? 'opacity-40 line-through cursor-not-allowed' : ''}`}>
              {s.label}
            </button>
          ))}
        </div>
      )}

      <h2 className="text-sm font-bold text-slate-900 mt-8 mb-3">6. What do you want to work on? (optional)</h2>
      <input type="text" value={topic} onChange={(e) => setTopic(e.target.value)}
        placeholder="e.g. A6 electrical diagnostics, mock exam review"
        className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:border-blue-900" />

      <button type="button" disabled={!slot || busy} onClick={() => void book()}
        className="mt-6 w-full py-3 px-6 text-sm font-semibold text-white bg-blue-900 rounded-lg hover:bg-blue-800 cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed">
        {busy ? 'Booking…' : slot ? 'Confirm Booking' : 'Pick a time to book'}
      </button>

      {mine.length > 0 && (
        <>
          <h2 className="font-display text-2xl font-bold text-slate-900 mt-12 mb-4">Your upcoming sessions</h2>
          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            {mine.map((b) => (
              <div key={b.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 border-b border-slate-100 last:border-b-0">
                <div>
                  <p className="text-sm font-semibold text-slate-900">
                    {SESSION_TYPES.find((t) => t.id === b.session_type)?.label || b.session_type} with {b.tutor_name}
                  </p>
                  <p className="text-xs text-slate-500">
                    {new Date(b.starts_at).toLocaleString('en-US', { timeZone: 'America/New_York', dateStyle: 'full', timeStyle: 'short' })} ET · {b.duration_minutes} minutes
                    {b.topic ? ` · ${b.topic}` : ''}
                  </p>
                </div>
                <button type="button" disabled={busy} onClick={() => void cancel(b.id)}
                  className="px-3 py-1.5 text-xs font-semibold text-red-700 bg-white border border-red-200 rounded-lg hover:bg-red-50 cursor-pointer disabled:opacity-60">
                  Cancel
                </button>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
