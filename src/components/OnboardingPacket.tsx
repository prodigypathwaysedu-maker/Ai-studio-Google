/**
 * Onboarding packet: intake form followed by the four Prodigy Pathways LLC
 * agreements (Terms of Service, EULA, Privacy Policy, Return Policy), each
 * electronically signed. Shown after enrollment and at first portal login.
 * On final submit, everything is POSTed to Netlify Forms ("student-intake"),
 * which emails the complete packet to Prodigy Pathways.
 */
import React, { useState } from 'react';
import { ArrowLeft } from 'lucide-react';
import { LEGAL_DOCUMENTS } from '../data/legalDocs';
import { saveOnboarding } from '../services/supabase';

export const INTAKE_COURSES = [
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

const SIGNATURE_FIELDS: Record<string, string> = {
  terms: 'terms-of-service',
  eula: 'eula',
  privacy: 'privacy-policy',
  'return-policy': 'return-policy',
};

export interface OnboardingInitial {
  name?: string;
  email?: string;
  phone?: string;
  course?: string;
  experience?: string;
}

export function OnboardingPacket({
  initial,
  onComplete,
  onBack,
}: {
  initial: OnboardingInitial;
  onComplete: () => void;
  onBack?: () => void;
}) {
  const [step, setStep] = useState(0); // 0 = intake, 1..4 = legal documents
  const [name, setName] = useState(initial.name || '');
  const [email, setEmail] = useState(initial.email || '');
  const [phone, setPhone] = useState(initial.phone || '');
  const [shop, setShop] = useState('');
  const [experience, setExperience] = useState(
    initial.experience || '2–5 Years Shop Experience'
  );
  const [course, setCourse] = useState(
    initial.course && INTAKE_COURSES.includes(initial.course)
      ? initial.course
      : INTAKE_COURSES[0]
  );
  const [targetTests, setTargetTests] = useState('');
  const [address, setAddress] = useState('');
  const [dob, setDob] = useState('');
  const [signatures, setSignatures] = useState<
    Record<string, { name: string; agreed: boolean; signedAt: string }>
  >({});
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const inputCls =
    'w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:border-blue-900';
  const labelCls = 'block text-xs font-semibold text-slate-700 mb-1.5';

  function handleIntakeContinue(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (name.trim().length < 2) {
      setError('Please enter your full name.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError('Please enter a valid email address.');
      return;
    }
    if (phone.replace(/\D/g, '').length < 10) {
      setError('Please enter a valid 10-digit phone number.');
      return;
    }
    if (!shop.trim()) {
      setError('Please enter your shop or employer.');
      return;
    }
    if (!targetTests.trim()) {
      setError('Please tell us which ASE tests you are targeting.');
      return;
    }
    if (!address.trim()) {
      setError('Please enter your address.');
      return;
    }
    if (!dob) {
      setError('Please enter your date of birth.');
      return;
    }
    setStep(1);
    window.scrollTo({ top: 0 });
  }

  async function handleFinalSubmit(finalSignature: {
    docId: string;
    name: string;
    signedAt: string;
  }) {
    setError(null);
    setBusy(true);
    try {
      const fields: Record<string, string> = {
        'form-name': 'student-intake',
        'bot-field': '',
        'full-name': name.trim(),
        'login-email': email.trim(),
        phone: phone.trim(),
        'shop-employer': shop.trim(),
        'years-experience': experience,
        course,
        'target-tests': targetTests.trim(),
        address: address.trim(),
        'date-of-birth': dob,
      };
      for (const doc of LEGAL_DOCUMENTS) {
        const prefix = SIGNATURE_FIELDS[doc.id];
        const isFinal = finalSignature.docId === doc.id;
        fields[`${prefix}-signature`] = isFinal
          ? finalSignature.name
          : signatures[doc.id]?.name || '';
        fields[`${prefix}-signed-at`] = isFinal
          ? finalSignature.signedAt
          : signatures[doc.id]?.signedAt || '';
      }
      void saveOnboarding({
        full_name: name.trim(),
        login_email: email.trim(),
        phone: phone.trim(),
        shop_employer: shop.trim(),
        years_experience: experience,
        course,
        target_tests: targetTests.trim(),
        address: address.trim(),
        date_of_birth: dob || null,
        terms_of_service_signature: fields['terms-of-service-signature'] || null,
        terms_of_service_signed_at: fields['terms-of-service-signed-at'] || null,
        eula_signature: fields['eula-signature'] || null,
        eula_signed_at: fields['eula-signed-at'] || null,
        privacy_policy_signature: fields['privacy-policy-signature'] || null,
        privacy_policy_signed_at: fields['privacy-policy-signed-at'] || null,
        return_policy_signature: fields['return-policy-signature'] || null,
        return_policy_signed_at: fields['return-policy-signed-at'] || null,
      });
      // Email Adrian a signed PDF of each agreement (best-effort).
      void fetch('/.netlify/functions/send-signed-pdfs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          studentName: name.trim(),
          studentEmail: email.trim(),
          course,
          signatures: Object.fromEntries(
            LEGAL_DOCUMENTS.map((d) => [
              d.id,
              {
                name: fields[`${SIGNATURE_FIELDS[d.id]}-signature`],
                signedAt: fields[`${SIGNATURE_FIELDS[d.id]}-signed-at`],
              },
            ])
          ),
        }),
      }).catch(() => {});
      const response = await fetch('/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams(fields).toString(),
      });
      if (!response.ok) {
        throw new Error(`Packet submission failed: ${response.status}`);
      }
    } catch {
      setError(
        'Something went wrong sending your information. Please try again, or email us at adrian@prodigypathways.com.'
      );
      setBusy(false);
      return;
    }
    setBusy(false);
    onComplete();
  }

  if (step >= 1) {
    const doc = LEGAL_DOCUMENTS[step - 1];
    const sig = signatures[doc.id] || { name: '', agreed: false, signedAt: '' };
    const isLast = step === LEGAL_DOCUMENTS.length;
    const canContinue = sig.name.trim().length >= 2 && sig.agreed && !busy;
    const setSig = (patch: Partial<typeof sig>) =>
      setSignatures((prev) => ({ ...prev, [doc.id]: { ...sig, ...patch } }));
    return (
      <div className="max-w-2xl mx-auto px-6 py-14">
        <p className="text-xs font-mono uppercase tracking-wider text-slate-500 mb-3">
          Onboarding · Step {step + 1} of {LEGAL_DOCUMENTS.length + 1}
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
              placeholder={name || 'Your full legal name'}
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
              I have read and agree to the {doc.title}. Typing my name above is
              my electronic signature.
            </span>
          </label>
          {error && (
            <p
              role="alert"
              className="text-xs font-semibold text-red-700 bg-red-50 border border-red-200 rounded-lg px-3.5 py-2.5"
            >
              {error}
            </p>
          )}
          <div className="flex gap-3">
            <button
              type="button"
              onClick={() => {
                setError(null);
                setStep(step - 1);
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
                setError(null);
                if (isLast) {
                  void handleFinalSubmit({
                    docId: doc.id,
                    name: sig.name.trim(),
                    signedAt: new Date().toISOString(),
                  });
                } else {
                  setStep(step + 1);
                  window.scrollTo({ top: 0 });
                }
              }}
              className="flex-1 py-3 px-6 text-sm font-semibold text-white bg-blue-900 rounded-lg hover:bg-blue-800 transition-colors cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
            >
              {busy
                ? 'Sending…'
                : isLast
                  ? 'Sign and Submit'
                  : 'Sign and Continue'}
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-xl mx-auto px-6 py-14">
      {onBack && (
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-slate-900 cursor-pointer mb-8"
        >
          <ArrowLeft className="w-4 h-4" /> Back to Prodigy Pathways
        </button>
      )}
      <p className="text-xs font-mono uppercase tracking-wider text-slate-500 mb-3">
        Onboarding · Step 1 of {LEGAL_DOCUMENTS.length + 1}
      </p>
      <h1 className="font-display text-3xl font-bold text-slate-900">
        Welcome to Prodigy Pathways
      </h1>
      <p className="text-sm text-slate-600 mt-2 mb-8">
        Before you start your course, tell us a little about yourself so we can
        tailor your training, then review and sign our agreements. This only
        takes a few minutes.
      </p>
      <form onSubmit={handleIntakeContinue} className="space-y-5">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="intake-name" className={labelCls}>Full Name</label>
            <input
              id="intake-name"
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Jordan Alvarez"
              className={inputCls}
            />
          </div>
          <div>
            <label htmlFor="intake-email" className={labelCls}>Email Address</label>
            <input
              id="intake-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="jordan@shoptech.com"
              className={inputCls}
            />
          </div>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="intake-phone" className={labelCls}>Phone Number</label>
            <input
              id="intake-phone"
              type="tel"
              required
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="(555) 234-5678"
              className={inputCls}
            />
          </div>
          <div>
            <label htmlFor="intake-shop" className={labelCls}>Shop / Employer</label>
            <input
              id="intake-shop"
              type="text"
              required
              value={shop}
              onChange={(e) => setShop(e.target.value)}
              placeholder="Alvarez Auto Repair"
              className={inputCls}
            />
          </div>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="intake-exp" className={labelCls}>Years of Experience</label>
            <select
              id="intake-exp"
              value={experience}
              onChange={(e) => setExperience(e.target.value)}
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
          <div>
            <label htmlFor="intake-course" className={labelCls}>
              Course You Are Enrolled In
            </label>
            <select
              id="intake-course"
              value={course}
              onChange={(e) => setCourse(e.target.value)}
              className={inputCls}
            >
              {INTAKE_COURSES.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>
        </div>
        <div>
          <label htmlFor="intake-targets" className={labelCls}>
            Which ASE Tests Are You Targeting?
          </label>
          <input
            id="intake-targets"
            type="text"
            required
            value={targetTests}
            onChange={(e) => setTargetTests(e.target.value)}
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
              value={address}
              onChange={(e) => setAddress(e.target.value)}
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
              value={dob}
              onChange={(e) => setDob(e.target.value)}
              className={inputCls}
            />
          </div>
        </div>
        {error && (
          <p
            role="alert"
            className="text-xs font-semibold text-red-700 bg-red-50 border border-red-200 rounded-lg px-3.5 py-2.5"
          >
            {error}
          </p>
        )}
        <button
          type="submit"
          className="w-full py-3 px-6 text-sm font-semibold text-white bg-blue-900 rounded-lg hover:bg-blue-800 transition-colors cursor-pointer"
        >
          Continue to Agreements
        </button>
      </form>
    </div>
  );
}
