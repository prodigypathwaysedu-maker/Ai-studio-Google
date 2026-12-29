/**
 * Prodigy Pathways — Student Portal (A1–A8 Automotive).
 *
 * Ported from the Muse student-portal prototype into the live site code.
 * State-based view switch only — no router. Login uses Firebase Auth
 * (email/password + Google) via src/services/portalAuth.ts. Progress is
 * saved in localStorage on this device.
 *
 * Media honesty: the NotebookLM video (8:20), audio (21:03) and slide-deck
 * PDF were never exported, so those lessons show "export not uploaded
 * yet" and study notes cover the content. An instructor can pick a local
 * exported file to preview it in-session (in-memory only — not saved to
 * the server; permanent uploads need Supabase Storage).
 */
import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  BookOpen,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  FileText,
  GraduationCap,
  Headphones,
  Layers,
  Map as MapIcon,
  Play,
  RotateCcw,
  Timer,
  Upload,
  User,
  Video,
  Wrench,
} from 'lucide-react';
import {
  ALL_LESSONS,
  FLASHCARD_COUNT,
  getFlashcardsForDeck,
  getQuizById,
  MOCK_EXAMS,
  PORTAL_MODULES,
  TOTAL_QUESTION_COUNT,
  type MockExam,
  type PortalLesson,
  type QuizQuestion,
} from '../data/portal';
import { LEGAL_DOCUMENTS } from '../data/legalDocs';
import {
  clearLocalSession,
  firebaseCreateAccount,
  firebaseSignInWithEmail,
  firebaseSignInWithGoogle,
  loadLocalSession,
  portalSignOut,
  type PortalStudent,
} from '../services/portalAuth';

type PortalView = 'dashboard' | 'module' | 'lesson' | 'mocks' | 'instructor';

function storageKey(email: string, suffix: string): string {
  return `pp_portal_${suffix}_${email.replace(/[^a-z0-9]/gi, '_').toLowerCase()}`;
}

function loadCompleted(email: string): string[] {
  try {
    const raw = localStorage.getItem(storageKey(email, 'progress'));
    return raw ? (JSON.parse(raw) as string[]) : [];
  } catch {
    return [];
  }
}

function saveCompleted(email: string, ids: string[]): void {
  try {
    localStorage.setItem(storageKey(email, 'progress'), JSON.stringify(ids));
  } catch {
    /* ignore */
  }
}

interface MockAttempt {
  examId: string;
  score: number;
  total: number;
  passed: boolean;
  date: string;
}

function loadMockAttempts(email: string): MockAttempt[] {
  try {
    const raw = localStorage.getItem(storageKey(email, 'mocks'));
    return raw ? (JSON.parse(raw) as MockAttempt[]) : [];
  } catch {
    return [];
  }
}

function saveMockAttempts(email: string, attempts: MockAttempt[]): void {
  try {
    localStorage.setItem(storageKey(email, 'mocks'), JSON.stringify(attempts));
  } catch {
    /* ignore */
  }
}

interface RosterEntry {
  name: string;
  email: string;
  lastSeen: string;
}

function loadRoster(): RosterEntry[] {
  try {
    const raw = localStorage.getItem('pp_portal_roster_v1');
    return raw ? (JSON.parse(raw) as RosterEntry[]) : [];
  } catch {
    return [];
  }
}

function recordRoster(student: PortalStudent): void {
  try {
    const roster = loadRoster().filter((r) => r.email !== student.email);
    roster.unshift({ name: student.name, email: student.email, lastSeen: new Date().toISOString() });
    localStorage.setItem('pp_portal_roster_v1', JSON.stringify(roster.slice(0, 100)));
  } catch {
    /* ignore */
  }
}

const INTAKE_COURSES = [
  'ASE A Series Certification Exam Preparation Course',
  'ASE B Series Certification Exam Preparation Course',
  'ASE C Series Certification Exam Prep',
  'ASE F Series Certification Exam Prep',
  'ASE G Series Certification Exam Prep',
  'ASE H Series Certification Exam Prep',
  'ASE L Series Certification Exam Prep',
  'ASE MIL Series Certification Exam Prep',
  'ASE P Series Certification Exam Prep',
  'ASE S Series Certification Exam Prep',
  'ASE A/B/C Certification Exam Prep',
  'Medium & Heavy-Duty Diesel Master Track (T1–T8)',
];

function loadIntakeDone(email: string): boolean {
  try {
    return localStorage.getItem(storageKey(email, 'intake')) === 'done';
  } catch {
    return false;
  }
}

function saveIntakeDone(email: string): void {
  try {
    localStorage.setItem(storageKey(email, 'intake'), 'done');
  } catch {
    /* ignore */
  }
}

const KIND_LABEL: Record<string, string> = {
  video: 'Video lesson',
  audio: 'Audio lesson',
  guide: 'Study notes',
  infographic: 'Infographic',
  simulator: 'Simulator',
  flashcards: 'Flashcards',
  quiz: 'Practice quiz',
  slides: 'Slide deck',
};

function KindIcon({ kind, className }: { kind: string; className?: string }) {
  const cls = className || 'w-4 h-4';
  switch (kind) {
    case 'video': return <Video className={cls} />;
    case 'audio': return <Headphones className={cls} />;
    case 'guide': return <BookOpen className={cls} />;
    case 'infographic': return <MapIcon className={cls} />;
    case 'simulator': return <Wrench className={cls} />;
    case 'flashcards': return <Layers className={cls} />;
    case 'quiz': return <FileText className={cls} />;
    case 'slides': return <GraduationCap className={cls} />;
    default: return <BookOpen className={cls} />;
  }
}

export function StudentPortal({ onBack }: { onBack: () => void }) {
  const [student, setStudent] = useState<PortalStudent | null>(() => loadLocalSession());
  const [view, setView] = useState<PortalView>('dashboard');
  const [selectedModuleId, setSelectedModuleId] = useState<string>(PORTAL_MODULES[0].id);
  const [selectedLessonId, setSelectedLessonId] = useState<string | null>(null);
  const [completed, setCompleted] = useState<string[]>(() => (student ? loadCompleted(student.email) : []));
  const [mockAttempts, setMockAttempts] = useState<MockAttempt[]>(() => (student ? loadMockAttempts(student.email) : []));
  const [localMedia, setLocalMedia] = useState<Record<string, { url: string; name: string }>>({});

  // Login form state
  const [authMode, setAuthMode] = useState<'signin' | 'create'>('signin');
  const [authName, setAuthName] = useState('');
  const [authEmail, setAuthEmail] = useState('');
  const [authPassword, setAuthPassword] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);
  const [authBusy, setAuthBusy] = useState(false);
  const [authNotice, setAuthNotice] = useState<string | null>(null);

  // Onboarding intake form state (shown once, at first login)
  const [intakeDone, setIntakeDone] = useState<boolean>(() =>
    student ? loadIntakeDone(student.email) : false
  );
  const [intakeName, setIntakeName] = useState(student?.name || '');
  const [intakePhone, setIntakePhone] = useState('');
  const [intakeShop, setIntakeShop] = useState('');
  const [intakeExperience, setIntakeExperience] = useState('2–5 Years Shop Experience');
  const [intakeCourse, setIntakeCourse] = useState(INTAKE_COURSES[0]);
  const [intakeTargetTests, setIntakeTargetTests] = useState('');
  const [intakeAddress, setIntakeAddress] = useState('');
  const [intakeDob, setIntakeDob] = useState('');
  const [intakeError, setIntakeError] = useState<string | null>(null);
  const [intakeBusy, setIntakeBusy] = useState(false);
  // Onboarding packet step: 0 = intake form, 1..4 = legal documents to sign
  const [packetStep, setPacketStep] = useState(0);
  const [signatures, setSignatures] = useState<
    Record<string, { name: string; agreed: boolean; signedAt: string }>
  >({});

  useEffect(() => {
    if (student) {
      setCompleted(loadCompleted(student.email));
      setMockAttempts(loadMockAttempts(student.email));
      recordRoster(student);
    }
  }, [student]);

  const completedSet = useMemo(() => new Set(completed), [completed]);
  const progressPct = Math.round((completed.length / ALL_LESSONS.length) * 100);
  const nextLesson = useMemo(
    () => ALL_LESSONS.find((l) => !completedSet.has(l.id)) || null,
    [completedSet],
  );
  const selectedModule = PORTAL_MODULES.find((m) => m.id === selectedModuleId) || PORTAL_MODULES[0];
  const selectedLesson: PortalLesson | null = useMemo(
    () => ALL_LESSONS.find((l) => l.id === selectedLessonId) || null,
    [selectedLessonId],
  );

  function handleSignedIn(next: PortalStudent) {
    setStudent(next);
    setIntakeDone(loadIntakeDone(next.email));
    setIntakeName(next.name || '');
    setView('dashboard');
    setAuthError(null);
    setAuthNotice(null);
  }

  async function handleIntakeSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!student) return;
    setIntakeError(null);
    if (intakeName.trim().length < 2) {
      setIntakeError('Please enter your full name.');
      return;
    }
    if (intakePhone.replace(/\D/g, '').length < 10) {
      setIntakeError('Please enter a valid 10-digit phone number.');
      return;
    }
    if (!intakeShop.trim()) {
      setIntakeError('Please enter your shop or employer.');
      return;
    }
    if (!intakeTargetTests.trim()) {
      setIntakeError('Please tell us which ASE tests you are targeting.');
      return;
    }
    if (!intakeAddress.trim()) {
      setIntakeError('Please enter your address.');
      return;
    }
    if (!intakeDob) {
      setIntakeError('Please enter your date of birth.');
      return;
    }
    // Intake is step 1 of the onboarding packet; everything is emailed
    // together once the legal documents are signed.
    setPacketStep(1);
    window.scrollTo({ top: 0 });
  }

  const SIGNATURE_FIELDS: Record<string, string> = {
    terms: 'terms-of-service',
    eula: 'eula',
    privacy: 'privacy-policy',
    'return-policy': 'return-policy',
  };

  async function handlePacketSubmit(
    finalSignature?: { docId: string; name: string; signedAt: string }
  ) {
    if (!student) return;
    setIntakeError(null);
    setIntakeBusy(true);
    try {
      const fields: Record<string, string> = {
        'form-name': 'student-intake',
        'bot-field': '',
        'full-name': intakeName.trim(),
        'login-email': student.email,
        phone: intakePhone.trim(),
        'shop-employer': intakeShop.trim(),
        'years-experience': intakeExperience,
        course: intakeCourse,
        'target-tests': intakeTargetTests.trim(),
        address: intakeAddress.trim(),
        'date-of-birth': intakeDob,
      };
      for (const doc of LEGAL_DOCUMENTS) {
        const prefix = SIGNATURE_FIELDS[doc.id];
        const isFinal = finalSignature?.docId === doc.id;
        fields[`${prefix}-signature`] = isFinal
          ? finalSignature.name
          : signatures[doc.id]?.name || '';
        fields[`${prefix}-signed-at`] = isFinal
          ? finalSignature.signedAt
          : signatures[doc.id]?.signedAt || '';
      }
      const response = await fetch('/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams(fields).toString(),
      });
      if (!response.ok) {
        throw new Error(`Packet submission failed: ${response.status}`);
      }
    } catch {
      setIntakeError(
        'Something went wrong sending your information. Please try again, or email us at adrian@prodigypathways.com.'
      );
      setIntakeBusy(false);
      return;
    }
    setIntakeBusy(false);
    saveIntakeDone(student.email);
    setIntakeDone(true);
  }

  async function handleEmailAuth(e: React.FormEvent) {
    e.preventDefault();
    setAuthError(null);
    setAuthNotice(null);
    const email = authEmail.trim();
    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailPattern.test(email)) {
      setAuthError('Please enter a valid email address.');
      return;
    }
    if (authMode === 'create' && authName.trim().length < 2) {
      setAuthError('Please enter your full name.');
      return;
    }
    if (!authPassword || authPassword.length < 6) {
      setAuthError('Password must be at least 6 characters.');
      return;
    }
    setAuthBusy(true);
    try {
      const result =
        authMode === 'create'
          ? await firebaseCreateAccount(authName, email, authPassword)
          : await firebaseSignInWithEmail(email, authPassword);
      if (result.ok) {
        handleSignedIn(result.student);
      } else if (result.code === 'provider-not-enabled') {
        setAuthError(result.message);
      } else {
        setAuthError(result.message);
      }
    } finally {
      setAuthBusy(false);
    }
  }

  async function handleGoogle() {
    setAuthError(null);
    setAuthBusy(true);
    try {
      const next = await firebaseSignInWithGoogle();
      handleSignedIn(next);
    } catch {
      setAuthError('Google sign-in did not complete. Please try again.');
    } finally {
      setAuthBusy(false);
    }
  }

  function markComplete(lessonId: string) {
    if (!student || completedSet.has(lessonId)) return;
    const next = [...completed, lessonId];
    setCompleted(next);
    saveCompleted(student.email, next);
  }

  function recordMockAttempt(attempt: MockAttempt) {
    if (!student) return;
    const next = [attempt, ...mockAttempts].slice(0, 30);
    setMockAttempts(next);
    saveMockAttempts(student.email, next);
  }

  async function handleSignOut() {
    await portalSignOut();
    setStudent(null);
    setView('dashboard');
    setSelectedLessonId(null);
  }

  function openModule(moduleId: string) {
    setSelectedModuleId(moduleId);
    setView('module');
    window.scrollTo({ top: 0 });
  }

  function openLesson(lesson: PortalLesson) {
    setSelectedLessonId(lesson.id);
    setView('lesson');
    window.scrollTo({ top: 0 });
  }

  function handleLocalMediaFile(lesson: PortalLesson, file: File | null) {
    if (!file) return;
    const url = URL.createObjectURL(file);
    setLocalMedia((prev) => ({ ...prev, [lesson.id]: { url, name: file.name } }));
  }

  /* ------------------------- Login ------------------------- */
  if (!student) {
    return (
      <div className="max-w-md mx-auto px-6 py-14">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-slate-900 cursor-pointer mb-8"
        >
          <ArrowLeft className="w-4 h-4" /> Back to Prodigy Pathways
        </button>
        <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8">
          <h1 className="font-display text-3xl font-bold text-slate-900 text-center">Student Login</h1>
          <div className="flex justify-center mt-6">
            <div className="inline-flex gap-1 p-1 bg-slate-200/70 rounded-lg mb-6">
              {(['signin', 'create'] as const).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => { setAuthMode(mode); setAuthError(null); setAuthNotice(null); }}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-md cursor-pointer ${authMode === mode ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'}`}
                >
                  {mode === 'signin' ? 'Sign in' : 'Create account'}
                </button>
              ))}
            </div>
          </div>

            <form onSubmit={handleEmailAuth} className="space-y-4">
              {authMode === 'create' && (
                <div>
                  <label htmlFor="portal-name" className="block text-xs font-semibold text-slate-700 mb-1.5">Full Name</label>
                  <input id="portal-name" type="text" value={authName} onChange={(e) => setAuthName(e.target.value)} placeholder="Jordan Alvarez" className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:border-blue-900" />
                </div>
              )}
              <div>
                <label htmlFor="portal-email" className="block text-xs font-semibold text-slate-700 mb-1.5">Email Address</label>
                <input id="portal-email" type="email" required value={authEmail} onChange={(e) => setAuthEmail(e.target.value)} placeholder="jordan@shoptech.com" className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:border-blue-900" />
              </div>
              <div>
                <label htmlFor="portal-password" className="block text-xs font-semibold text-slate-700 mb-1.5">Password</label>
                <input id="portal-password" type="password" required value={authPassword} onChange={(e) => setAuthPassword(e.target.value)} placeholder="At least 6 characters" className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:border-blue-900" />
              </div>
              {authError && (
                <p role="alert" className="text-xs font-semibold text-red-700 bg-red-50 border border-red-200 rounded-lg px-3.5 py-2.5">{authError}</p>
              )}
              {authNotice && (
                <p className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-3.5 py-2.5">{authNotice}</p>
              )}
              <button type="submit" disabled={authBusy} className="w-full py-3 px-6 text-sm font-semibold text-white bg-blue-900 rounded-lg hover:bg-blue-800 transition-colors cursor-pointer disabled:opacity-60">
                {authBusy ? 'Please wait…' : authMode === 'create' ? 'Create Account & Sign In' : 'Sign In with Email & Password'}
              </button>
            </form>

            <div className="my-5 flex items-center gap-3 text-xs text-slate-400">
              <span className="flex-1 border-t border-slate-200" />
              <span>or</span>
              <span className="flex-1 border-t border-slate-200" />
            </div>

            <button type="button" onClick={handleGoogle} disabled={authBusy} className="w-full py-2.5 px-4 text-sm font-semibold text-slate-800 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors cursor-pointer disabled:opacity-60">
              Continue with Google
            </button>
        </div>
      </div>
    );
  }

  /* ------------------- Onboarding intake (first login) ------------------- */
  if (!intakeDone) {
    const inputCls =
      'w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:border-blue-900';
    const labelCls = 'block text-xs font-semibold text-slate-700 mb-1.5';

    if (packetStep >= 1) {
      const doc = LEGAL_DOCUMENTS[packetStep - 1];
      const sig = signatures[doc.id] || { name: '', agreed: false, signedAt: '' };
      const isLast = packetStep === LEGAL_DOCUMENTS.length;
      const canContinue = sig.name.trim().length >= 2 && sig.agreed && !intakeBusy;
      const setSig = (patch: Partial<typeof sig>) =>
        setSignatures((prev) => ({
          ...prev,
          [doc.id]: { ...sig, ...patch },
        }));
      return (
        <div className="max-w-2xl mx-auto px-6 py-14">
          <p className="text-xs font-mono uppercase tracking-wider text-slate-500 mb-3">
            Onboarding · Step {packetStep + 1} of {LEGAL_DOCUMENTS.length + 1}
          </p>
          <h1 className="font-display text-3xl font-bold text-slate-900">{doc.title}</h1>
          <p className="text-sm text-slate-600 mt-2 mb-6">
            Please read the {doc.title} below, then sign electronically at the
            bottom to continue.
          </p>
          <div className="bg-white border border-slate-200 rounded-xl p-6 max-h-[50vh] overflow-y-auto space-y-4">
            {doc.paragraphs.map((p, i) => (
              <p key={i} className="text-sm leading-relaxed text-slate-700">{p}</p>
            ))}
          </div>
          <div className="mt-6 space-y-4">
            <div>
              <label htmlFor="sig-name" className={labelCls}>
                Electronic Signature — Type Your Full Legal Name
              </label>
              <input
                id="sig-name"
                type="text"
                value={sig.name}
                onChange={(e) => setSig({ name: e.target.value })}
                placeholder={intakeName || 'Your full legal name'}
                className={inputCls}
              />
            </div>
            <label className="flex items-start gap-2.5 text-sm text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={sig.agreed}
                onChange={(e) => setSig({ agreed: e.target.checked })}
                className="mt-0.5"
              />
              <span>
                I have read and agree to the {doc.title}. Typing my name above
                is my electronic signature.
              </span>
            </label>
            {intakeError && (
              <p
                role="alert"
                className="text-xs font-semibold text-red-700 bg-red-50 border border-red-200 rounded-lg px-3.5 py-2.5"
              >
                {intakeError}
              </p>
            )}
            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => {
                  setIntakeError(null);
                  setPacketStep(packetStep - 1);
                  window.scrollTo({ top: 0 });
                }}
                className="px-4 py-3 text-sm font-semibold text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 cursor-pointer"
              >
                Back
              </button>
              <button
                type="button"
                disabled={!canContinue}
                onClick={() => {
                  setSig({ signedAt: new Date().toISOString() });
                  setIntakeError(null);
                  if (isLast) {
                    void handlePacketSubmit({
                      docId: doc.id,
                      name: sig.name.trim(),
                      signedAt: new Date().toISOString(),
                    });
                  } else {
                    setPacketStep(packetStep + 1);
                    window.scrollTo({ top: 0 });
                  }
                }}
                className="flex-1 py-3 px-6 text-sm font-semibold text-white bg-blue-900 rounded-lg hover:bg-blue-800 transition-colors cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
              >
                {intakeBusy
                  ? 'Sending…'
                  : isLast
                    ? 'Sign and Submit — Enter Student Portal'
                    : `Sign and Continue`}
              </button>
            </div>
          </div>
        </div>
      );
    }

    return (
      <div className="max-w-xl mx-auto px-6 py-14">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-slate-900 cursor-pointer mb-8"
        >
          <ArrowLeft className="w-4 h-4" /> Back to Prodigy Pathways
        </button>
        <p className="text-xs font-mono uppercase tracking-wider text-slate-500 mb-3">
          Onboarding · Step 1 of {LEGAL_DOCUMENTS.length + 1}
        </p>
        <h1 className="font-display text-3xl font-bold text-slate-900">
          Welcome to Prodigy Pathways
        </h1>
        <p className="text-sm text-slate-600 mt-2 mb-8">
          Before you start your course, tell us a little about yourself so we
          can tailor your training, then review and sign our agreements. This
          only takes a few minutes.
        </p>
        <form onSubmit={handleIntakeSubmit} className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="intake-name" className={labelCls}>Full Name</label>
              <input
                id="intake-name"
                type="text"
                required
                value={intakeName}
                onChange={(e) => setIntakeName(e.target.value)}
                placeholder="Jordan Alvarez"
                className={inputCls}
              />
            </div>
            <div>
              <label htmlFor="intake-phone" className={labelCls}>Phone Number</label>
              <input
                id="intake-phone"
                type="tel"
                required
                value={intakePhone}
                onChange={(e) => setIntakePhone(e.target.value)}
                placeholder="(555) 234-5678"
                className={inputCls}
              />
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="intake-shop" className={labelCls}>Shop / Employer</label>
              <input
                id="intake-shop"
                type="text"
                required
                value={intakeShop}
                onChange={(e) => setIntakeShop(e.target.value)}
                placeholder="Alvarez Auto Repair"
                className={inputCls}
              />
            </div>
            <div>
              <label htmlFor="intake-exp" className={labelCls}>Years of Experience</label>
              <select
                id="intake-exp"
                value={intakeExperience}
                onChange={(e) => setIntakeExperience(e.target.value)}
                className={inputCls}
              >
                <option value="Apprentice / Entry-Level (< 2 Years)">
                  Apprentice / Entry-Level (&lt; 2 Years)
                </option>
                <option value="2–5 Years Shop Experience">
                  2–5 Years Shop Experience
                </option>
                <option value="5+ Years Senior Technician">
                  5+ Years Senior Technician
                </option>
                <option value="Service Advisor / Shop Manager">
                  Service Advisor / Shop Manager
                </option>
              </select>
            </div>
          </div>
          <div>
            <label htmlFor="intake-course" className={labelCls}>
              Course You Are Enrolled In
            </label>
            <select
              id="intake-course"
              value={intakeCourse}
              onChange={(e) => setIntakeCourse(e.target.value)}
              className={inputCls}
            >
              {INTAKE_COURSES.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="intake-targets" className={labelCls}>
              Which ASE Tests Are You Targeting?
            </label>
            <input
              id="intake-targets"
              type="text"
              required
              value={intakeTargetTests}
              onChange={(e) => setIntakeTargetTests(e.target.value)}
              placeholder="A1, A5, A6"
              className={inputCls}
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="intake-address" className={labelCls}>Address</label>
              <input
                id="intake-address"
                type="text"
                required
                autoComplete="street-address"
                value={intakeAddress}
                onChange={(e) => setIntakeAddress(e.target.value)}
                placeholder="Street, City, State, ZIP"
                className={inputCls}
              />
            </div>
            <div>
              <label htmlFor="intake-dob" className={labelCls}>Date of Birth</label>
              <input
                id="intake-dob"
                type="date"
                required
                value={intakeDob}
                onChange={(e) => setIntakeDob(e.target.value)}
                className={inputCls}
              />
            </div>
          </div>
          {intakeError && (
            <p
              role="alert"
              className="text-xs font-semibold text-red-700 bg-red-50 border border-red-200 rounded-lg px-3.5 py-2.5"
            >
              {intakeError}
            </p>
          )}
          <button
            type="submit"
            disabled={intakeBusy}
            className="w-full py-3 px-6 text-sm font-semibold text-white bg-blue-900 rounded-lg hover:bg-blue-800 transition-colors cursor-pointer disabled:opacity-60 disabled:cursor-wait"
          >
            Continue to Agreements
          </button>
        </form>
      </div>
    );
  }

  /* ------------------------- Dashboard ------------------------- */
  if (view === 'dashboard') {
    return (
      <div className="max-w-6xl mx-auto px-6 py-10">
        <div className="flex flex-wrap items-start justify-between gap-4 mb-8">
          <div>
            <button type="button" onClick={onBack} className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-slate-900 cursor-pointer mb-3">
              <ArrowLeft className="w-4 h-4" /> Back to site
            </button>
            <h1 className="font-display text-3xl sm:text-4xl font-bold text-slate-900">Welcome back, {student.name.split(' ')[0]}</h1>
            <p className="text-sm text-slate-600 mt-1">
              A1–A8 Automotive Technician · {completed.length} of {ALL_LESSONS.length} lessons complete · Signed in with Firebase
            </p>
          </div>
          <div className="flex gap-2">
            <button type="button" onClick={() => setView('mocks')} className="px-4 py-2 text-xs font-semibold text-white bg-blue-900 rounded-lg hover:bg-blue-800 cursor-pointer inline-flex items-center gap-1.5">
              <Timer className="w-4 h-4" /> Mock Exams
            </button>
            <button type="button" onClick={() => setView('instructor')} className="px-4 py-2 text-xs font-semibold text-slate-800 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 cursor-pointer inline-flex items-center gap-1.5">
              <User className="w-4 h-4" /> Instructor
            </button>
            <button type="button" onClick={handleSignOut} className="px-4 py-2 text-xs font-semibold text-slate-800 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 cursor-pointer">
              Sign out
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 mb-10">
          <div className="lg:col-span-8 bg-blue-900 text-white rounded-xl p-6">
            <p className="text-xs font-mono uppercase tracking-wider text-amber-300">Your progress</p>
            <p className="font-display text-4xl font-bold mt-1 tabular-nums">{progressPct}%</p>
            <div className="mt-3 h-2 bg-white/20 rounded-full overflow-hidden">
              <div className="h-full bg-amber-500 rounded-full transition-all" style={{ width: `${progressPct}%` }} />
            </div>
            <p className="text-xs text-blue-100 mt-2">{completed.length} of {ALL_LESSONS.length} lessons · {FLASHCARD_COUNT} flashcards · {TOTAL_QUESTION_COUNT} questions · 3 timed mocks at 85%</p>
          </div>
          <div className="lg:col-span-4 bg-white border border-slate-200 rounded-xl p-6">
            <p className="text-xs font-mono uppercase text-slate-500">Continue where you left off</p>
            {nextLesson ? (
              <>
                <p className="font-display text-xl font-bold text-slate-900 mt-2">{nextLesson.title}</p>
                <p className="text-xs text-slate-600 mt-1">{KIND_LABEL[nextLesson.kind]} · {nextLesson.duration}</p>
                <button type="button" onClick={() => openLesson(nextLesson)} className="mt-4 px-4 py-2 text-xs font-semibold text-white bg-blue-900 rounded-lg hover:bg-blue-800 cursor-pointer inline-flex items-center gap-1.5">
                  <Play className="w-4 h-4" /> Open lesson
                </button>
              </>
            ) : (
              <p className="font-display text-xl font-bold text-slate-900 mt-2">Course complete — great work.</p>
            )}
          </div>
        </div>

        <h2 className="font-display text-2xl font-bold text-slate-900 mb-4">All 8 ASE Areas</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {PORTAL_MODULES.map((mod) => {
            const done = mod.lessons.filter((l) => completedSet.has(l.id)).length;
            return (
              <article key={mod.id} className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between">
                <div>
                  <div className="flex items-center gap-2 text-xs font-mono text-slate-500">
                    <span className="font-semibold text-amber-700">{mod.code}</span>
                    <span>·</span>
                    <span>{mod.lessons.length} lessons</span>
                    <span>·</span>
                    <span>{done}/{mod.lessons.length} complete</span>
                    {mod.reviewPending && (
                      <span className="ml-1 px-2 py-0.5 text-[10px] font-semibold bg-amber-100 text-amber-800 rounded-full">general ASE knowledge — review pending</span>
                    )}
                  </div>
                  <h3 className="font-display text-2xl font-bold text-slate-900 mt-2">{mod.title}</h3>
                  <p className="text-sm text-slate-600 leading-relaxed mt-1">{mod.summary}</p>
                </div>
                <button type="button" onClick={() => openModule(mod.id)} className="mt-5 px-4 py-2 text-xs font-semibold text-white bg-blue-900 rounded-lg hover:bg-blue-800 cursor-pointer self-start">
                  Open {mod.code} lessons
                </button>
              </article>
            );
          })}
        </div>
      </div>
    );
  }

  /* ------------------------- Module view ------------------------- */
  if (view === 'module') {
    const done = selectedModule.lessons.filter((l) => completedSet.has(l.id)).length;
    return (
      <div className="max-w-6xl mx-auto px-6 py-10">
        <button type="button" onClick={() => setView('dashboard')} className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-slate-900 cursor-pointer mb-4">
          <ChevronLeft className="w-4 h-4" /> All areas
        </button>
        <p className="text-xs font-mono uppercase tracking-wider text-amber-700 font-semibold">{selectedModule.code} · {done}/{selectedModule.lessons.length} complete</p>
        <h1 className="font-display text-3xl sm:text-4xl font-bold text-slate-900 mt-1">{selectedModule.title}</h1>
        <p className="text-sm text-slate-600 mt-2 max-w-2xl">{selectedModule.summary}</p>
        {selectedModule.reviewPending && (
          <p className="mt-3 text-xs font-semibold text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2 inline-block">
            General ASE knowledge — review pending. This material was generated from general ASE knowledge, not a source PDF. Please review it for accuracy before relying on it.
          </p>
        )}
        <div className="mt-8 space-y-3">
          {selectedModule.lessons.map((lesson, idx) => {
            const isDone = completedSet.has(lesson.id);
            return (
              <button key={lesson.id} type="button" onClick={() => openLesson(lesson)} className="w-full text-left bg-white border border-slate-200 rounded-xl p-5 hover:border-blue-900 transition-colors cursor-pointer">
                <span className="flex items-start gap-4">
                  <span className={`mt-0.5 w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${isDone ? 'bg-emerald-100 text-emerald-700' : 'bg-blue-50 text-blue-900'}`}>
                    {isDone ? <CheckCircle2 className="w-5 h-5" /> : <KindIcon kind={lesson.kind} className="w-5 h-5" />}
                  </span>
                  <span className="flex-1">
                    <span className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-mono text-slate-500">Lesson {idx + 1} · {KIND_LABEL[lesson.kind]} · {lesson.duration}</span>
                      {lesson.reviewPending && <span className="px-2 py-0.5 text-[10px] font-semibold bg-amber-100 text-amber-800 rounded-full">general ASE knowledge — review pending</span>}
                    </span>
                    <span className="block font-display text-xl font-bold text-slate-900 mt-1">{lesson.title}</span>
                    <span className="block text-sm text-slate-600 mt-0.5">{lesson.description}</span>
                  </span>
                </span>
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  /* ------------------------- Lesson sub-views ------------------------- */

  function MediaBlock({ lesson, localFile, onPickFile }: {
    lesson: PortalLesson;
    localFile?: { url: string; name: string };
    onPickFile: (file: File | null) => void;
  }) {
    const isVideo = lesson.mediaType === 'video';
    const isAudio = lesson.mediaType === 'audio';
    return (
      <div className="bg-slate-900 text-white rounded-xl p-6">
        {localFile ? (
          <div className="space-y-3">
            {isVideo && <video controls src={localFile.url} className="w-full rounded-lg bg-black" />}
            {isAudio && <audio controls src={localFile.url} className="w-full" />}
            {lesson.mediaType === 'pdf' && (
              <a href={localFile.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-blue-900 bg-white rounded-lg">
                <FileText className="w-4 h-4" /> Open {localFile.name}
              </a>
            )}
            <p className="text-xs text-slate-300">Previewing local file “{localFile.name}” on this device only — it is not saved to the portal. Upload the exported file through the instructor tools for permanent access.</p>
          </div>
        ) : (
          <div className="space-y-3">
            <p className="font-display text-xl font-bold flex items-center gap-2">
              {isVideo ? <Video className="w-5 h-5 text-amber-400" /> : isAudio ? <Headphones className="w-5 h-5 text-amber-400" /> : <FileText className="w-5 h-5 text-amber-400" />}
              {lesson.mediaLabel || 'Media'}
            </p>
            <p className="text-sm text-slate-300 leading-relaxed">
              The exported {isVideo ? 'video' : isAudio ? 'audio' : 'PDF'} file has not been uploaded to the portal yet. The study notes below cover the same material in the meantime.
            </p>
            <label className="inline-flex items-center gap-2 px-3 py-2 text-xs font-semibold text-slate-900 bg-white rounded-lg cursor-pointer">
              <Upload className="w-4 h-4" /> Instructor: preview an exported file
              <input type="file" accept={isVideo ? 'video/*' : isAudio ? 'audio/*' : 'application/pdf'} className="hidden" onChange={(e) => onPickFile(e.target.files ? e.target.files[0] : null)} />
            </label>
          </div>
        )}
      </div>
    );
  }

  function BlueprintSvg() {
    // Portal illustration of the engine block (numbered markers 1–7).
    // The NotebookLM infographic file has not been uploaded yet.
    return (
      <svg viewBox="0 0 560 220" role="img" aria-label="Engine block blueprint illustration" className="w-full h-auto bg-white border border-slate-200 rounded-xl">
        <rect x="20" y="30" width="520" height="160" rx="10" fill="#eff6ff" stroke="#1e3a8a" strokeWidth="2" />
        <rect x="60" y="55" width="440" height="34" rx="6" fill="#dbeafe" stroke="#1e3a8a" />
        <text x="280" y="77" textAnchor="middle" fontSize="13" fontWeight="700" fill="#1e3a8a">HEAD &amp; VALVETRAIN</text>
        <rect x="60" y="100" width="440" height="26" rx="6" fill="#fef3c7" stroke="#b45309" />
        <text x="280" y="118" textAnchor="middle" fontSize="13" fontWeight="700" fill="#92400e">DECK &amp; GASKET</text>
        {[110, 200, 290, 380].map((cx) => (
          <g key={cx}>
            <circle cx={cx} cy="152" r="16" fill="#ffffff" stroke="#1e3a8a" strokeWidth="2" />
            <circle cx={cx} cy="152" r="6" fill="#f59e0b" />
          </g>
        ))}
        <text x="280" y="182" textAnchor="middle" fontSize="11" fill="#334155">BORES · WATER JACKETS</text>
        <line x1="60" y1="205" x2="500" y2="205" stroke="#0f172a" strokeWidth="5" strokeLinecap="round" />
        <text x="280" y="215" textAnchor="middle" fontSize="11" fill="#334155">CRANKSHAFT · MAIN CAPS · OIL PAN</text>
        {[[70, 60], [150, 105], [240, 152], [330, 152], [420, 152], [500, 205], [40, 205]].map(([x, y], i) => (
          <g key={i}>
            <circle cx={x} cy={y} r="11" fill="#f59e0b" stroke="#ffffff" strokeWidth="2" />
            <text x={x} y={y + 4} textAnchor="middle" fontSize="12" fontWeight="700" fill="#ffffff">{i + 1}</text>
          </g>
        ))}
      </svg>
    );
  }

  function FlashcardRunner({ deckId }: { deckId: string }) {
    const cards = useMemo(() => getFlashcardsForDeck(deckId), [deckId]);
    const [index, setIndex] = useState(0);
    const [flipped, setFlipped] = useState(false);
    if (cards.length === 0) return <p className="text-sm text-slate-600">No flashcards in this deck yet.</p>;
    const card = cards[index];
    return (
      <div className="space-y-4">
        <button
          type="button"
          onClick={() => setFlipped((f) => !f)}
          className="w-full min-h-[180px] bg-white border-2 border-blue-900 rounded-xl p-6 text-left cursor-pointer hover:shadow-md transition-shadow"
        >
          <p className="text-xs font-mono uppercase text-slate-500">Card {index + 1} of {cards.length} · tap to flip</p>
          <p className="font-display text-2xl font-bold text-slate-900 mt-3">{flipped ? card.back : card.front}</p>
          <p className="text-xs text-slate-500 mt-3">{flipped ? 'Answer' : 'Question'}</p>
        </button>
        <div className="flex items-center justify-between">
          <button type="button" disabled={index === 0} onClick={() => { setIndex((i) => Math.max(0, i - 1)); setFlipped(false); }} className="px-3 py-2 text-xs font-semibold text-slate-800 bg-white border border-slate-300 rounded-lg disabled:opacity-40 cursor-pointer inline-flex items-center gap-1">
            <ChevronLeft className="w-4 h-4" /> Previous
          </button>
          <button type="button" onClick={() => { setIndex((i) => (i + 1) % cards.length); setFlipped(false); }} className="px-3 py-2 text-xs font-semibold text-white bg-blue-900 rounded-lg cursor-pointer inline-flex items-center gap-1">
            Next card <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    );
  }

  function QuizRunner({ quizId, onFinished }: { quizId: string; onFinished: (score: number, total: number) => void }) {
    const quiz = useMemo(() => getQuizById(quizId), [quizId]);
    const [index, setIndex] = useState(0);
    const [picked, setPicked] = useState<number | null>(null);
    const [answers, setAnswers] = useState<number[]>([]);
    const [done, setDone] = useState(false);
    const finishedRef = useRef(false);
    if (!quiz) return <p className="text-sm text-slate-600">Quiz not found.</p>;
    const questions = quiz.questions;
    const score = answers.reduce((n, a, i) => (a === questions[i].answer ? n + 1 : n), 0);
    if (done && !finishedRef.current) {
      finishedRef.current = true;
      onFinished(score, questions.length);
    }
    if (done) {
      return (
        <div className="space-y-4">
          <div className="bg-white border border-slate-200 rounded-xl p-6">
            <p className="font-display text-2xl font-bold text-slate-900">Your score: {score} / {questions.length} ({Math.round((score / questions.length) * 100)}%)</p>
            <p className="text-sm text-slate-600 mt-1">{score / questions.length >= 0.85 ? 'Above the 85% benchmark — well done.' : 'Below the 85% benchmark. Review the explanations and try again.'}</p>
          </div>
          {questions.map((q, i) => (
            <div key={q.id} className="bg-white border border-slate-200 rounded-xl p-5">
              <p className="text-sm font-semibold text-slate-900">{i + 1}. {q.question}</p>
              <p className={`text-xs mt-2 font-semibold ${answers[i] === q.answer ? 'text-emerald-700' : 'text-red-700'}`}>
                {answers[i] === q.answer ? 'Correct' : `Your answer: ${q.options[answers[i]] ?? '—'} · Correct: ${q.options[q.answer]}`}
              </p>
              <p className="text-xs text-slate-600 mt-1">{q.explanation}</p>
            </div>
          ))}
          <button type="button" onClick={() => { setIndex(0); setPicked(null); setAnswers([]); setDone(false); finishedRef.current = false; }} className="px-4 py-2 text-xs font-semibold text-slate-800 bg-white border border-slate-300 rounded-lg cursor-pointer inline-flex items-center gap-1.5">
            <RotateCcw className="w-4 h-4" /> Retake quiz
          </button>
        </div>
      );
    }
    const q = questions[index];
    return (
      <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
        <p className="text-xs font-mono text-slate-500">Question {index + 1} of {questions.length} · {quiz.title}</p>
        <p className="font-display text-xl font-bold text-slate-900">{q.question}</p>
        <div className="space-y-2">
          {q.options.map((opt, i) => (
            <button key={i} type="button" onClick={() => setPicked(i)} className={`w-full text-left px-4 py-3 text-sm rounded-lg border cursor-pointer ${picked === i ? 'border-blue-900 bg-blue-50 text-slate-900' : 'border-slate-300 bg-white text-slate-800 hover:bg-slate-50'}`}>
              {opt}
            </button>
          ))}
        </div>
        <button
          type="button"
          disabled={picked === null}
          onClick={() => {
            setAnswers((a) => [...a, picked as number]);
            setPicked(null);
            if (index + 1 >= questions.length) setDone(true);
            else setIndex((i) => i + 1);
          }}
          className="px-4 py-2 text-xs font-semibold text-white bg-blue-900 rounded-lg cursor-pointer disabled:opacity-40"
        >
          {index + 1 >= questions.length ? 'Finish quiz' : 'Next question'}
        </button>
      </div>
    );
  }

  function SimulatorRunner({ lesson, onAllBaysDone }: { lesson: PortalLesson; onAllBaysDone: () => void }) {
    const bays = lesson.simulatorBays || [];
    const [bayId, setBayId] = useState(bays[0]?.id || '');
    const [picked, setPicked] = useState<number | null>(null);
    const [solved, setSolved] = useState<string[]>([]);
    const bay = bays.find((b) => b.id === bayId) || bays[0];
    if (!bay) return null;
    const isSolved = solved.includes(bay.id);
    return (
      <div className="space-y-4">
        <div className="flex flex-wrap gap-2">
          {bays.map((b, i) => (
            <button key={b.id} type="button" onClick={() => { setBayId(b.id); setPicked(null); }} className={`px-3 py-2 text-xs font-semibold rounded-lg cursor-pointer ${b.id === bay.id ? 'bg-blue-900 text-white' : solved.includes(b.id) ? 'bg-emerald-100 text-emerald-800' : 'bg-white border border-slate-300 text-slate-800'}`}>
              Bay {i + 1} {solved.includes(b.id) ? '✓' : ''}
            </button>
          ))}
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-3">
          <p className="text-xs font-mono text-slate-500">{bay.areas}{bay.dtc ? ` · DTC ${bay.dtc}` : ' · No code — symptom only'}</p>
          <h3 className="font-display text-2xl font-bold text-slate-900">{bay.title}</h3>
          <p className="text-sm text-slate-600 leading-relaxed">{bay.symptom}</p>
          <div className="space-y-2 pt-2">
            {bay.options.map((opt, i) => (
              <button key={i} type="button" disabled={isSolved} onClick={() => setPicked(i)} className={`w-full text-left px-4 py-3 text-sm rounded-lg border cursor-pointer disabled:cursor-default ${picked === i ? (i === bay.answer ? 'border-emerald-600 bg-emerald-50' : 'border-red-500 bg-red-50') : 'border-slate-300 bg-white hover:bg-slate-50'}`}>
                {opt}
              </button>
            ))}
          </div>
          {picked !== null && (
            <div className={`rounded-lg px-4 py-3 text-sm ${picked === bay.answer ? 'bg-emerald-50 text-emerald-800' : 'bg-red-50 text-red-800'}`}>
              <p className="font-semibold">{picked === bay.answer ? 'Correct diagnosis.' : 'Not quite — review the reasoning below.'}</p>
              <p className="mt-1">{bay.diagnosis}</p>
              {!isSolved && picked === bay.answer && (
                <button type="button" onClick={() => {
                  const next = [...solved, bay.id];
                  setSolved(next);
                  if (next.length >= bays.length) onAllBaysDone();
                }} className="mt-3 px-3 py-1.5 text-xs font-semibold text-white bg-emerald-700 rounded-lg cursor-pointer">
                  Mark bay solved
                </button>
              )}
              {!isSolved && picked !== bay.answer && (
                <button type="button" onClick={() => setPicked(null)} className="mt-3 px-3 py-1.5 text-xs font-semibold text-slate-800 bg-white border border-slate-300 rounded-lg cursor-pointer">
                  Try again
                </button>
              )}
            </div>
          )}
        </div>
        <p className="text-xs text-slate-500">{solved.length} of {bays.length} bays solved.</p>
      </div>
    );
  }

  /* ------------------------- Lesson view ------------------------- */
  if (view === 'lesson' && selectedLesson) {
    const lesson = selectedLesson;
    const isDone = completedSet.has(lesson.id);
    const moduleOfLesson = PORTAL_MODULES.find((m) => m.lessons.some((l) => l.id === lesson.id)) || selectedModule;
    return (
      <div className="max-w-6xl mx-auto px-6 py-10">
        <button type="button" onClick={() => { setSelectedModuleId(moduleOfLesson.id); setView('module'); }} className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-slate-900 cursor-pointer mb-4">
          <ChevronLeft className="w-4 h-4" /> {moduleOfLesson.code} {moduleOfLesson.title}
        </button>
        <p className="text-xs font-mono uppercase tracking-wider text-amber-700 font-semibold">{KIND_LABEL[lesson.kind]} · {lesson.duration}</p>
        <h1 className="font-display text-3xl sm:text-4xl font-bold text-slate-900 mt-1">{lesson.title}</h1>
        <p className="text-sm text-slate-600 mt-2 max-w-2xl">{lesson.description}</p>
        {lesson.reviewPending && (
          <p className="mt-3 text-xs font-semibold text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2 inline-block">
            General ASE knowledge — review pending. This material was generated from general ASE knowledge, not a source PDF. Please review it for accuracy before relying on it.
          </p>
        )}

        <div className="mt-8 space-y-6">
          {(lesson.kind === 'video' || lesson.kind === 'audio' || lesson.kind === 'slides') && (
            <MediaBlock lesson={lesson} localFile={localMedia[lesson.id]} onPickFile={(f) => handleLocalMediaFile(lesson, f)} />
          )}

          {lesson.kind === 'slides' && lesson.slideTitles && (
            <div className="bg-white border border-slate-200 rounded-xl p-6">
              <p className="text-xs font-mono uppercase text-slate-500 mb-3">Slide outline — 15 slides (deck file not uploaded yet)</p>
              <ol className="space-y-2">
                {lesson.slideTitles.map((title, i) => (
                  <li key={i} className="flex gap-3 text-sm">
                    <span className="w-7 h-7 shrink-0 rounded-lg bg-blue-50 text-blue-900 font-mono text-xs font-bold flex items-center justify-center">{i + 1}</span>
                    <span className="text-slate-800 pt-1">{title}</span>
                  </li>
                ))}
              </ol>
            </div>
          )}

          {lesson.kind === 'infographic' && (
            <div className="space-y-4">
              <BlueprintSvg />
              <p className="text-xs text-slate-500">Portal illustration of the engine blueprint. The NotebookLM infographic file has not been uploaded yet.</p>
              {lesson.bullets && (
                <div className="bg-white border border-slate-200 rounded-xl p-6">
                  <p className="text-xs font-mono uppercase text-slate-500 mb-3">Blueprint legend</p>
                  <ol className="space-y-1.5">
                    {lesson.bullets.map((b, i) => (
                      <li key={i} className="text-sm text-slate-800"><span className="font-mono font-bold text-amber-700">{i + 1}.</span> {b}</li>
                    ))}
                  </ol>
                </div>
              )}
            </div>
          )}

          {lesson.sections && lesson.sections.map((section) => (
            <div key={section.heading} className="bg-white border border-slate-200 rounded-xl p-6">
              <h2 className="font-display text-2xl font-bold text-slate-900">{section.heading}</h2>
              <p className="text-sm text-slate-600 leading-relaxed mt-2">{section.body}</p>
            </div>
          ))}

          {lesson.kind === 'flashcards' && lesson.flashcardDeckId && (
            <FlashcardRunner deckId={lesson.flashcardDeckId} />
          )}

          {lesson.kind === 'guide' && lesson.flashcardDeckId && (
            <div className="bg-white border border-slate-200 rounded-xl p-6">
              <h2 className="font-display text-2xl font-bold text-slate-900 mb-4">Quick flashcards — A5 Brakes</h2>
              <FlashcardRunner deckId={lesson.flashcardDeckId} />
            </div>
          )}

          {lesson.kind === 'quiz' && lesson.quizId && (
            <QuizRunner quizId={lesson.quizId} onFinished={() => markComplete(lesson.id)} />
          )}

          {lesson.kind === 'simulator' && (
            <SimulatorRunner lesson={lesson} onAllBaysDone={() => markComplete(lesson.id)} />
          )}

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => markComplete(lesson.id)}
              disabled={isDone}
              className={`px-5 py-2.5 text-sm font-semibold rounded-lg cursor-pointer inline-flex items-center gap-2 ${isDone ? 'bg-emerald-100 text-emerald-800 cursor-default' : 'bg-blue-900 text-white hover:bg-blue-800'}`}
            >
              <CheckCircle2 className="w-4 h-4" />
              {isDone ? 'Lesson complete' : 'Mark lesson complete'}
            </button>
            <span className="text-xs text-slate-500">
              {lesson.kind === 'video' || lesson.kind === 'audio' ? 'Study notes cover the media content until the exported file is uploaded.' : ''}
            </span>
          </div>
        </div>
      </div>
    );
  }

  /* ------------------------- Mock exams ------------------------- */
  if (view === 'mocks') {
    return (
      <MockExamsView
        student={student}
        attempts={mockAttempts}
        onRecord={recordMockAttempt}
        onBack={() => setView('dashboard')}
      />
    );
  }

  /* ------------------------- Instructor ------------------------- */
  if (view === 'instructor') {
    const roster = loadRoster();
    return (
      <div className="max-w-6xl mx-auto px-6 py-10">
        <button type="button" onClick={() => setView('dashboard')} className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-slate-900 cursor-pointer mb-4">
          <ChevronLeft className="w-4 h-4" /> Back to dashboard
        </button>
        <h1 className="font-display text-3xl sm:text-4xl font-bold text-slate-900">Instructor View</h1>
        <p className="text-sm text-slate-600 mt-2 max-w-2xl">
          Enrolled students on this device, and the media files still missing from the portal. The roster only shows students who have signed in on this device — a shared roster needs a backend (Supabase) before the portal goes live.
        </p>

        <h2 className="font-display text-2xl font-bold text-slate-900 mt-10 mb-4">Enrolled students (this device)</h2>
        {roster.length === 0 ? (
          <p className="text-sm text-slate-600">No students have signed in on this device yet.</p>
        ) : (
          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            {roster.map((r) => {
              const done = loadCompleted(r.email);
              const attempts = loadMockAttempts(r.email);
              const best = attempts.length > 0 ? Math.max(...attempts.map((a) => Math.round((a.score / a.total) * 100))) : null;
              return (
                <div key={r.email} className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 border-b border-slate-100 last:border-b-0">
                  <div>
                    <p className="text-sm font-semibold text-slate-900">{r.name}</p>
                    <p className="text-xs text-slate-500">{r.email} · last seen {new Date(r.lastSeen).toLocaleDateString()}</p>
                  </div>
                  <p className="text-xs font-mono text-slate-600 tabular-nums">
                    {done.length}/{ALL_LESSONS.length} lessons · {attempts.length} mock attempt{attempts.length === 1 ? '' : 's'}{best !== null ? ` · best ${best}%` : ''}
                  </p>
                </div>
              );
            })}
          </div>
        )}

        <h2 className="font-display text-2xl font-bold text-slate-900 mt-10 mb-4">Media files still missing</h2>
        <div className="space-y-3">
          {[
            { name: 'Video Overview — “Anatomy of the Engine Block” (8:20)', detail: 'Download the video file from the Studio output in the notebook “Automotive Diagnostic and Repair Mastery”. This replaces the study notes in the A1 video lesson with the real video.' },
            { name: 'Audio Overview — “Diagnosing Interconnected Vehicle Network Faults” (21:03)', detail: 'Download the audio file from the Studio output. This is the A6 audio lesson.' },
            { name: 'Finished 15-slide deck — export as PDF', detail: 'Export the deck as PDF from the Studio output. The outline is already in the portal as the A8 review lesson; the file makes it playable.' },
          ].map((item) => (
            <div key={item.name} className="bg-white border border-slate-200 rounded-xl p-5">
              <p className="text-sm font-semibold text-slate-900">{item.name}</p>
              <p className="text-sm text-slate-600 mt-1">{item.detail}</p>
            </div>
          ))}
        </div>
        <p className="text-xs text-slate-500 mt-4">
          Instructors can preview an exported file from inside a video, audio or slide lesson (the file plays on this device only). Permanent uploads need file storage — Supabase Storage is the next step.
        </p>
      </div>
    );
  }

  return null;
}

/* ------------------------- Mock exams view ------------------------- */

function MockExamsView({ student, attempts, onRecord, onBack }: {
  student: PortalStudent;
  attempts: MockAttempt[];
  onRecord: (a: MockAttempt) => void;
  onBack: () => void;
}) {
  const [activeExam, setActiveExam] = useState<MockExam | null>(null);
  const [index, setIndex] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [answers, setAnswers] = useState<number[]>([]);
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [result, setResult] = useState<{ score: number; total: number; passed: boolean } | null>(null);
  const resultRef = useRef(false);

  useEffect(() => {
    if (!activeExam || result) return;
    const timer = window.setInterval(() => {
      setSecondsLeft((s) => {
        if (s <= 1) {
          window.clearInterval(timer);
          return 0;
        }
        return s - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [activeExam, result]);

  useEffect(() => {
    if (activeExam && secondsLeft === 0 && !result) {
      finishExam(answers);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [secondsLeft]);

  function startExam(exam: MockExam) {
    setActiveExam(exam);
    setIndex(0);
    setPicked(null);
    setAnswers([]);
    setSecondsLeft(exam.minutes * 60);
    setResult(null);
    resultRef.current = false;
  }

  function finishExam(finalAnswers: number[]) {
    if (!activeExam || resultRef.current) return;
    resultRef.current = true;
    const questions = activeExam.questions;
    const score = finalAnswers.reduce((n, a, i) => (a === questions[i].answer ? n + 1 : n), 0);
    const passed = (score / questions.length) * 100 >= activeExam.passMark;
    setResult({ score, total: questions.length, passed });
    onRecord({ examId: activeExam.id, score, total: questions.length, passed, date: new Date().toISOString() });
  }

  function formatTime(totalSeconds: number): string {
    const m = Math.floor(totalSeconds / 60);
    const s = totalSeconds % 60;
    return `${m}:${s.toString().padStart(2, '0')}`;
  }

  if (activeExam && !result) {
    const q = activeExam.questions[index];
    return (
      <div className="max-w-6xl mx-auto px-6 py-10">
        <div className="flex items-center justify-between mb-6">
          <p className="text-xs font-mono uppercase tracking-wider text-amber-700 font-semibold">{activeExam.title}</p>
          <p className={`text-sm font-mono font-bold tabular-nums ${secondsLeft < 120 ? 'text-red-700' : 'text-slate-900'}`}>
            <Clock className="w-4 h-4 inline mr-1" /> {formatTime(secondsLeft)} left
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
          <p className="text-xs font-mono text-slate-500">Question {index + 1} of {activeExam.questions.length} · Pass mark {activeExam.passMark}%</p>
          <p className="font-display text-xl font-bold text-slate-900">{q.question}</p>
          <div className="space-y-2">
            {q.options.map((opt, i) => (
              <button key={i} type="button" onClick={() => setPicked(i)} className={`w-full text-left px-4 py-3 text-sm rounded-lg border cursor-pointer ${picked === i ? 'border-blue-900 bg-blue-50 text-slate-900' : 'border-slate-300 bg-white text-slate-800 hover:bg-slate-50'}`}>
                {opt}
              </button>
            ))}
          </div>
          <button
            type="button"
            disabled={picked === null}
            onClick={() => {
              const nextAnswers = [...answers, picked as number];
              setAnswers(nextAnswers);
              setPicked(null);
              if (index + 1 >= activeExam.questions.length) finishExam(nextAnswers);
              else setIndex((i) => i + 1);
            }}
            className="px-4 py-2 text-xs font-semibold text-white bg-blue-900 rounded-lg cursor-pointer disabled:opacity-40"
          >
            {index + 1 >= activeExam.questions.length ? 'Submit exam' : 'Next question'}
          </button>
        </div>
      </div>
    );
  }

  if (activeExam && result) {
    const questions = activeExam.questions;
    return (
      <div className="max-w-6xl mx-auto px-6 py-10">
        <div className="bg-white border border-slate-200 rounded-xl p-6 mb-6">
          <p className="font-display text-3xl font-bold text-slate-900">Your score: {result.score} / {result.total} ({Math.round((result.score / result.total) * 100)}%)</p>
          <p className={`text-sm font-semibold mt-1 ${result.passed ? 'text-emerald-700' : 'text-red-700'}`}>
            {result.passed ? `Passed — above the ${activeExam.passMark}% benchmark.` : `Not passed — the benchmark is ${activeExam.passMark}%. Review the explanations and try again.`}
          </p>
        </div>
        {questions.map((q, i) => (
          <div key={q.id} className="bg-white border border-slate-200 rounded-xl p-5 mb-3">
            <p className="text-sm font-semibold text-slate-900">{i + 1}. {q.question}</p>
            <p className={`text-xs mt-2 font-semibold ${answers[i] === q.answer ? 'text-emerald-700' : 'text-red-700'}`}>
              {answers[i] === q.answer ? 'Correct' : `Your answer: ${q.options[answers[i]] ?? '—'} · Correct: ${q.options[q.answer]}`}
            </p>
            <p className="text-xs text-slate-600 mt-1">{q.explanation}</p>
          </div>
        ))}
        <button type="button" onClick={() => { setActiveExam(null); setResult(null); setAnswers([]); }} className="px-4 py-2 text-xs font-semibold text-white bg-blue-900 rounded-lg cursor-pointer">
          Back to mock exams
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto px-6 py-10">
      <button type="button" onClick={onBack} className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-slate-900 cursor-pointer mb-4">
        <ChevronLeft className="w-4 h-4" /> Back to dashboard
      </button>
      <h1 className="font-display text-3xl sm:text-4xl font-bold text-slate-900">Timed Mock Exams</h1>
      <p className="text-sm text-slate-600 mt-2 max-w-2xl">
        Three timed exams, 10 questions each, 20 minutes per exam. You need {MOCK_EXAMS[0].passMark}% or higher on each to meet the Pass Guarantee benchmark.
      </p>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5 mt-8">
        {MOCK_EXAMS.map((exam) => {
          const examAttempts = attempts.filter((a) => a.examId === exam.id);
          const best = examAttempts.length > 0 ? Math.max(...examAttempts.map((a) => Math.round((a.score / a.total) * 100))) : null;
          return (
            <article key={exam.id} className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between">
              <div>
                <p className="text-xs font-mono text-slate-500">{exam.areas} · {exam.questions.length} questions · {exam.minutes} min</p>
                <h3 className="font-display text-2xl font-bold text-slate-900 mt-2">{exam.title}</h3>
                <p className="text-sm text-slate-600 mt-1">
                  {examAttempts.length === 0 ? 'No attempts yet.' : `${examAttempts.length} attempt${examAttempts.length === 1 ? '' : 's'} · best ${best}%${best !== null && best >= exam.passMark ? ' · passed' : ''}`}
                </p>
              </div>
              <button type="button" onClick={() => startExam(exam)} className="mt-5 px-4 py-2 text-xs font-semibold text-white bg-blue-900 rounded-lg hover:bg-blue-800 cursor-pointer self-start inline-flex items-center gap-1.5">
                <Timer className="w-4 h-4" /> Start exam
              </button>
            </article>
          );
        })}
      </div>
      {attempts.length > 0 && (
        <div className="mt-10">
          <h2 className="font-display text-2xl font-bold text-slate-900 mb-4">Your attempts</h2>
          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            {attempts.map((a, i) => {
              const exam = MOCK_EXAMS.find((e) => e.id === a.examId);
              return (
                <div key={i} className="flex flex-wrap items-center justify-between gap-3 px-5 py-3 border-b border-slate-100 last:border-b-0">
                  <p className="text-sm font-semibold text-slate-900">{exam ? exam.title : a.examId}</p>
                  <p className="text-xs font-mono text-slate-600 tabular-nums">
                    {a.score}/{a.total} ({Math.round((a.score / a.total) * 100)}%) · {a.passed ? 'Passed' : 'Not passed'} · {new Date(a.date).toLocaleDateString()}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      )}
      <p className="text-xs text-slate-500 mt-6">Signed in as {student.name} ({student.email}). Attempts are saved on this device only.</p>
    </div>
  );
}

export default StudentPortal;
