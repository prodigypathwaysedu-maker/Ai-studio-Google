import React, { useState } from 'react';
import { ArrowRight, CheckCircle2, ShieldCheck, Wrench } from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import {
  CERTIFICATION_TRACKS,
  CertificationTrack,
  GRADUATE_OUTCOMES,
  PASS_GUARANTEE_STEPS,
} from './data/courses';
import { AnimatedCounter } from './components/AnimatedCounter';
import { CourseSyllabusModal } from './components/CourseSyllabusModal';
import { GoogleChatHub } from './components/GoogleChatHub';
import { StudentPortal } from './components/StudentPortal';
import { OnboardingPacket } from './components/OnboardingPacket';
import { saveEnrollment } from './services/supabase';
import { tutoringImage } from './assets/tutoringImage';
import heroImage from './assets/images/hero_automotive_bay_1793856288574.jpg';

type TrackFilter = 'all' | 'ase-core' | 'hybrid-ev' | 'diesel';

interface EnrollmentSubmission {
  confirmationCode: string;
  fullName: string;
  email: string;
  phone: string;
  trackTitle: string;
  tuition: string;
  experienceLevel: string;
}

// Course pricing for every ASE series offered.
const COURSE_PRICING = [
  {
    id: 'a-series',
    name: 'ASE A Series Certification Exam Preparation Course',
    price: '$9,500',
  },
  {
    id: 'b-series',
    name: 'ASE B Series Certification Exam Preparation Course',
    price: '$3,800',
  },
  {
    id: 'c-series',
    name: 'ASE C Series Certification Exam Prep',
    price: '$3,800',
  },
  {
    id: 'f-series',
    name: 'ASE F Series Certification Exam Prep',
    price: '$3,800',
  },
  {
    id: 'g-series',
    name: 'ASE G Series Certification Exam Prep',
    price: '$3,800',
  },
  {
    id: 'h-series',
    name: 'ASE H Series Certification Exam Prep',
    price: '$7,000',
  },
  {
    id: 'l-series',
    name: 'ASE L Series Certification Exam Prep',
    price: '$7,000',
  },
  {
    id: 'mil-series',
    name: 'ASE MIL Series Certification Exam Prep',
    price: '$9,000',
  },
  {
    id: 'p-series',
    name: 'ASE P Series Certification Exam Prep',
    price: '$2,200',
  },
  {
    id: 's-series',
    name: 'ASE S Series Certification Exam Prep',
    price: '$8,500',
  },
  {
    id: 'abc-series',
    name: 'ASE A/B/C Certification Exam Prep',
    price: '$18,500',
  },
];

// Prices for the four tracks featured on this site. The T1–T8 diesel
// track price is still to be confirmed, so it shows a contact prompt
// instead of an invented price.
const TRACK_PRICES: Record<string, { price: string | null }> = {
  'master-ase': {
    price: '$9,500',
  },
  'hybrid-ev-l3': {
    price: '$7,000',
  },
  'diesel-t1-t8': {
    price: null,
  },
  'ase-service-consultant': {
    price: '$3,800',
  },
};

// Every course a visitor can enroll in: the 11 priced series plus the
// T1-T8 diesel track, whose price is still to be confirmed.
const ENROLLMENT_COURSES = [
  ...COURSE_PRICING,
  {
    id: 't-series',
    name: 'Medium & Heavy-Duty Diesel Master Track (T1–T8)',
    price: null as string | null,
  },
];

// Featured track cards map onto the enrollment course they price-match.
const TRACK_TO_COURSE: Record<string, string> = {
  'master-ase': 'a-series',
  'hybrid-ev-l3': 'l-series',
  'diesel-t1-t8': 't-series',
  'ase-service-consultant': 'c-series',
};

export function App() {
  const prefersReducedMotion = useReducedMotion();
  // Site view: marketing home page, or the A1–A8 student portal.
  const [view, setView] = useState<'home' | 'portal' | 'onboarding'>('home');
  const [activeFilter, setActiveFilter] = useState<TrackFilter>('all');
  const [inspectedTrack, setInspectedTrack] =
    useState<CertificationTrack | null>(null);
  const [heroImgError, setHeroImgError] = useState<boolean>(false);
  const [cardImgErrors, setCardImgErrors] = useState<Record<string, boolean>>(
    {}
  );

  // Enrollment form state
  const [selectedCourseId, setSelectedCourseId] =
    useState<string>('a-series');
  const [fullName, setFullName] = useState<string>('');
  const [email, setEmail] = useState<string>('');
  const [phone, setPhone] = useState<string>('');
  const [experienceLevel, setExperienceLevel] = useState<string>(
    '2–5 Years Shop Experience'
  );
  const [formError, setFormError] = useState<string | null>(null);
  const [submission, setSubmission] = useState<EnrollmentSubmission | null>(
    null
  );

  const filteredTracks =
    activeFilter === 'all'
      ? CERTIFICATION_TRACKS
      : CERTIFICATION_TRACKS.filter((t) => t.category === activeFilter);

  const selectedCourse =
    ENROLLMENT_COURSES.find((c) => c.id === selectedCourseId) ||
    ENROLLMENT_COURSES[0];

  const handleSelectCourseForEnrollment = (courseId: string) => {
    setSelectedCourseId(courseId);
    setSubmission(null);
    const el = document.getElementById('enroll');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const handleSelectTrackForEnrollment = (trackId: string) => {
    handleSelectCourseForEnrollment(TRACK_TO_COURSE[trackId] || 'a-series');
  };

  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);

  const handleEnrollmentSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!fullName.trim() || fullName.trim().length < 2) {
      setFormError('Please enter your full name.');
      return;
    }
    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailPattern.test(email.trim())) {
      setFormError('Please enter a valid email address.');
      return;
    }
    const digits = phone.replace(/\D/g, '');
    if (digits.length < 10) {
      setFormError('Please enter a valid 10-digit phone number.');
      return;
    }

    const code = `MC-${Math.floor(100000 + Math.random() * 900000)}`;
    const tuition = selectedCourse.price || 'Contact us for pricing';

    // Send the submission to Netlify Forms (the hidden static form in
    // index.html), which emails it to Prodigy Pathways. Only show the
    // confirmation screen once the submission has actually been received.
    setIsSubmitting(true);
    try {
      const body = new URLSearchParams({
        'form-name': 'enrollment',
        'bot-field': '',
        'full-name': fullName.trim(),
        email: email.trim(),
        phone: phone.trim(),
        course: selectedCourse.name,
        tuition,
        'experience-level': experienceLevel,
        'confirmation-code': code,
      });
      const response = await fetch('/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: body.toString(),
      });
      if (!response.ok) {
        throw new Error(`Form submission failed: ${response.status}`);
      }
    } catch {
      setFormError(
        'Something went wrong sending your enrollment. Please try again, or email us at adrian@prodigypathways.com.'
      );
      setIsSubmitting(false);
      return;
    }
    setIsSubmitting(false);

    setSubmission({
      confirmationCode: code,
      fullName: fullName.trim(),
      email: email.trim(),
      phone: phone.trim(),
      trackTitle: selectedCourse.name,
      tuition,
      experienceLevel,
    });
    void saveEnrollment({
      confirmation_code: code,
      full_name: fullName.trim(),
      email: email.trim(),
      phone: phone.trim(),
      course: selectedCourse.name,
      tuition,
      experience_level: experienceLevel,
    });
    // After enrolling, the student completes the onboarding intake form and
    // signs the four agreements before seeing the confirmation.
    setView('onboarding');
    window.scrollTo({ top: 0 });
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F8F9FA] text-slate-900">
      {/* Top Bar Contract: 3 Zones separated by gap-8 */}
      <header className="sticky top-0 z-40 bg-[#F8F9FA]/95 backdrop-blur-sm border-b border-slate-200">
        <div className="max-w-6xl mx-auto px-6 py-4 flex items-center justify-between gap-8">
          {/* Zone 1: Single text element wordmark */}
          <a
            href="#"
            onClick={(e) => {
              e.preventDefault();
              setView('home');
              window.scrollTo({ top: 0 });
            }}
            className="font-display text-2xl font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0"
          >
            Prodigy Pathways
          </a>

          {/* Zone 2: 4 concise single-line text navigation links */}
          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600"
          >
            <a
              href="#programs"
              onClick={() => setView('home')}
              className="hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Programs
            </a>
            <a
              href="#pricing"
              onClick={() => setView('home')}
              className="hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Pricing
            </a>
            <a
              href="#guarantee"
              onClick={() => setView('home')}
              className="hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Pass Guarantee
            </a>
            <a
              href="#chat"
              onClick={() => setView('home')}
              className="hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Study Chat
            </a>
            <a
              href="#enroll"
              onClick={() => setView('home')}
              className="hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Enroll
            </a>
            <button
              type="button"
              onClick={() => setView('portal')}
              className="hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Student Login
            </button>
          </nav>

          {/* Zone 3: 1 primary action + Student Login */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setView('portal')}
              className="px-4 py-2 text-xs font-semibold text-slate-800 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Student Login
            </button>
            <a
              href="#enroll"
              onClick={() => setView('home')}
              className="px-4 py-2 text-xs font-semibold text-white bg-blue-900 rounded-lg hover:bg-blue-800 transition-colors whitespace-nowrap shrink-0"
            >
              Start Enrollment
            </a>
          </div>
        </div>
      </header>

      {view === 'portal' ? (
        <StudentPortal onBack={() => setView('home')} />
      ) : view === 'onboarding' && submission ? (
        <main className="flex-1">
          <OnboardingPacket
            initial={{
              name: submission.fullName,
              email: submission.email,
              phone: submission.phone,
              course: submission.trackTitle,
              experience: submission.experienceLevel,
            }}
            onComplete={() => {
              try {
                const key = `pp_portal_intake_${submission.email
                  .replace(/[^a-z0-9]/gi, '_')
                  .toLowerCase()}`;
                localStorage.setItem(key, 'done');
              } catch {
                /* ignore */
              }
              setView('home');
              window.scrollTo({ top: 0 });
              setTimeout(() => {
                document
                  .getElementById('enroll')
                  ?.scrollIntoView({ behavior: 'smooth' });
              }, 50);
            }}
          />
        </main>
      ) : (
      <main className="flex-1">
        {/* Section 1: Hero Split + Full-Width 4-Column KPI Strip */}
        <section className="max-w-6xl mx-auto px-6 pt-10 pb-14">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
            {/* Left Column: Proposition & Primary CTA */}
            <div className="lg:col-span-7 flex flex-col justify-center py-2 space-y-6">
              <p className="text-xs font-mono uppercase tracking-wider text-amber-700 font-semibold">
                Accredited Trade &amp; Automotive Certification Academy
              </p>

              <h1
                className="font-display font-bold tracking-tight text-slate-900 leading-[1.04]"
                style={{
                  fontSize: 'clamp(2.5rem, 4.4vw, 4rem)',
                  textWrap: 'balance',
                }}
              >
                Pass Your ASE Mechanic Certifications on the First Attempt.
              </h1>

              <p className="text-base text-slate-600 leading-relaxed max-w-xl">
                Prodigy Pathways delivers structured 12 to 16 week online trade programs for automotive, hybrid/EV, and heavy-diesel technicians—backed by a{' '}
                <strong className="font-semibold text-slate-900">
                  96.4% verified first-time pass rate
                </strong>{' '}
                and a 100% tuition-back guarantee.
              </p>

              <div className="flex flex-wrap items-center gap-4 pt-2">
                <a
                  href="#programs"
                  className="inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold text-white bg-blue-900 rounded-lg hover:bg-blue-800 transition-colors whitespace-nowrap shrink-0"
                >
                  <span>Explore Certification Tracks</span>
                  <ArrowRight className="w-4 h-4" />
                </a>
                <a
                  href="#guarantee"
                  className="px-5 py-3 text-sm font-semibold text-slate-800 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
                >
                  Read Pass Guarantee
                </a>
              </div>
            </div>

            {/* Right Column: High-Impact 16:9 / Full-Height Training Bay Visual */}
            <div className="lg:col-span-5">
              <div className="relative h-72 sm:h-96 lg:h-full min-h-[320px] w-full rounded-xl overflow-hidden border border-slate-200 bg-slate-900">
                {!heroImgError ? (
                  <img
                    src={heroImage}
                    alt="Prodigy Pathways automotive diagnostic training bay with hydraulic lift and oscilloscope workstation"
                    referrerPolicy="no-referrer"
                    onError={() => setHeroImgError(true)}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex flex-col items-center justify-center p-8 text-center bg-gradient-to-br from-slate-900 to-slate-800 text-white">
                    <Wrench className="w-10 h-10 text-amber-500 mb-3" />
                    <p className="font-display text-2xl font-bold">
                      Prodigy Pathways Diagnostic Bay
                    </p>
                    <p className="text-xs text-slate-300 mt-1">
                      ASE A1–A8 · L3 Hybrid · T1–T8 Diesel
                    </p>
                  </div>
                )}
                <div className="
                  absolute inset-x-0 bottom-0 p-5
                  bg-gradient-to-t from-slate-950/85 via-slate-950/40 to-transparent
                  text-white
                ">
                  <p className="text-xs font-mono text-amber-300">
                    2027 COHORT ENROLLMENT OPEN
                  </p>
                  <p className="text-sm font-medium mt-0.5">
                    48+ Virtual Diagnostic Bay Labs &amp; Proctored Exam Sprints
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Full-Width 3-Column KPI Strip Below Hero Split */}
          <div className="mt-10 grid grid-cols-1 sm:grid-cols-3 gap-4">
            {[
              {
                target: 96.4,
                display: null,
                decimals: 1,
                suffix: '%',
                useCommas: false,
                label: 'First-Time Exam Pass Rate',
                sub: 'Audited across 2025–2026 graduates',
              },
              {
                target: 100,
                display: null,
                decimals: 0,
                suffix: '%',
                useCommas: false,
                label: 'Tuition-Back Guarantee',
                sub: 'Plus official exam retake fee covered',
              },
              {
                target: 16,
                display: '12 to 16 Weeks',
                decimals: 0,
                suffix: ' Weeks',
                useCommas: false,
                label: 'Structured Course Format',
                sub: 'Self-paced video + live instructor chat',
              },
            ].map((kpi, idx) => (
              <motion.div
                key={kpi.label}
                initial={
                  prefersReducedMotion ? false : { opacity: 0, y: 8 }
                }
                animate={{ opacity: 1, y: 0 }}
                transition={{
                  duration: 0.35,
                  delay: prefersReducedMotion ? 0 : idx * 0.05,
                  ease: [0.16, 1, 0.3, 1],
                }}
                className="bg-white border border-slate-200 rounded-xl p-5"
              >
                <p className="text-3xl font-bold font-mono tabular-nums text-slate-900">
                  {kpi.display ?? (
                    <AnimatedCounter
                      target={kpi.target}
                      decimals={kpi.decimals}
                      suffix={kpi.suffix}
                      useCommas={kpi.useCommas}
                    />
                  )}
                </p>
                <p className="text-xs font-semibold text-slate-700 mt-1">
                  {kpi.label}
                </p>
                <p className="text-xs text-slate-500 mt-0.5">{kpi.sub}</p>
              </motion.div>
            ))}
          </div>
        </section>

        {/* Section 2: Structured Course-Style Certification Programs */}
        <section
          id="programs"
          className="max-w-6xl mx-auto px-6 py-14 border-t border-slate-200"
        >
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-8">
            <div className="space-y-2 max-w-2xl">
              <p className="text-xs font-mono uppercase tracking-wider text-amber-700 font-semibold">
                Structured Course-Style Curriculum
              </p>
              <h2 className="font-display text-3xl sm:text-4xl font-bold text-slate-900">
                Trade &amp; Mechanic Certification Tracks
              </h2>
              <p className="text-sm sm:text-base text-slate-600">
                Every track follows a 12 to 16 week syllabus combining HD diagnostic teardowns, virtual fault-tree labs, and three timed proctored mock exams.
              </p>
            </div>

            {/* Interactive Filter Segmented Control */}
            <div
              role="group"
              aria-label="Filter certification tracks"
              className="inline-flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg self-start md:self-auto"
            >
              {(
                [
                  { id: 'all', label: 'All Tracks' },
                  { id: 'ase-core', label: 'ASE Core' },
                  { id: 'hybrid-ev', label: 'Hybrid & EV' },
                  { id: 'diesel', label: 'Heavy Diesel' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveFilter(tab.id)}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    activeFilter === tab.id
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          {/* Asymmetric Bento Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {filteredTracks.map((track, idx) => {
              const isFeatured =
                activeFilter === 'all' && idx === 0 && track.featured;
              const colSpanClass = isFeatured
                ? 'lg:col-span-7'
                : activeFilter === 'all' && idx === 1
                ? 'lg:col-span-5'
                : 'lg:col-span-6';

              return (
                <article
                  key={track.id}
                  className={`${colSpanClass} bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col justify-between`}
                >
                  <div>
                    {track.imageUrl && (
                      <div className="aspect-[16/10] w-full bg-slate-900 overflow-hidden border-b border-slate-200">
                        {!cardImgErrors[track.id] ? (
                          <img
                            loading="lazy"
                            src={track.imageUrl}
                            alt={track.imageAlt || track.title}
                            referrerPolicy="no-referrer"
                            onError={() =>
                              setCardImgErrors((prev) => ({
                                ...prev,
                                [track.id]: true,
                              }))
                            }
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center bg-slate-900 text-white">
                            <Wrench className="w-8 h-8 text-amber-500 mb-2" />
                            <p className="font-display text-xl font-bold">
                              {track.code}
                            </p>
                          </div>
                        )}
                      </div>
                    )}

                    <div className="p-6 space-y-3">
                      {/* Clean unboxed metadata with typographic separators */}
                      <div className="flex flex-wrap items-center gap-2 text-xs font-mono text-slate-500 tabular-nums">
                        <span className="font-semibold text-amber-700">
                          {track.indexLabel}. {track.code}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{track.durationRange} Weeks</span>
                        <span aria-hidden="true">·</span>
                        <span>{track.labHours} Lab Hours</span>
                        <span aria-hidden="true">·</span>
                        <span className="text-slate-900 font-semibold">
                          {track.passRate} Pass Rate
                        </span>
                      </div>

                      <h3 className="font-display text-2xl font-bold text-slate-900">
                        {track.title}
                      </h3>

                      <p className="text-sm text-slate-600 leading-relaxed">
                        {track.summary}
                      </p>

                      {/* Preview of first 3 syllabus modules */}
                      <div className="pt-2 space-y-1.5 border-t border-slate-100">
                        {track.syllabus.slice(0, 3).map((wk) => (
                          <div
                            key={wk.week}
                            className="text-xs"
                          >
                            <span className="text-slate-700 font-medium block truncate">
                              Module {wk.week}: {wk.title}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Card Footer Actions */}
                  <div className="px-6 py-4 bg-slate-50/70 border-t border-slate-200 flex flex-wrap items-center justify-between gap-4">
                    <div>
                      {TRACK_PRICES[track.id]?.price ? (
                        <p className="font-display text-2xl font-bold text-slate-900 tabular-nums">
                          {TRACK_PRICES[track.id].price}
                          <span className="ml-2 text-xs font-mono font-semibold text-slate-500">
                            tuition
                          </span>
                        </p>
                      ) : (
                        <a
                          href="#enroll"
                          className="font-display text-lg font-bold text-blue-900 hover:underline underline-offset-4"
                        >
                          Contact us for pricing
                        </a>
                      )}
                      <span className="block mt-1 text-xs font-mono font-semibold text-slate-700">
                        100% Pass-Rate Guarantee Included
                      </span>
                    </div>

                    <div className="flex items-center gap-2.5">
                      <button
                        type="button"
                        onClick={() => setInspectedTrack(track)}
                        className="px-3.5 py-2 text-xs font-semibold text-slate-800 bg-white border border-slate-300 rounded-lg hover:bg-slate-100 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        View 12 to 16 Week Syllabus
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          handleSelectTrackForEnrollment(track.id)
                        }
                        className="px-4 py-2 text-xs font-semibold text-white bg-blue-900 rounded-lg hover:bg-blue-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        Enroll
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </section>

        {/* Section 3: Tailored classes, 1-on-1 tutoring & course pricing */}
        <section
          id="pricing"
          className="max-w-6xl mx-auto px-6 py-14 border-t border-slate-200"
        >
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-6 space-y-4">
              <p className="text-xs font-mono uppercase tracking-wider text-amber-700 font-semibold">
                Why Prodigy Pathways Is Different
              </p>
              <h2 className="font-display text-3xl sm:text-4xl font-bold text-slate-900">
                Not a generic video library. A class built around you.
              </h2>
              <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
                Most ASE prep companies sell every student the same recorded
                course and leave you to figure out the rest alone. Prodigy
                Pathways is different. Your class is tailored to the
                certification you&rsquo;re chasing, your experience level, and
                the areas where you&rsquo;re losing points &mdash; and with
                custom 1-on-1 tutoring, an instructor works directly with you
                on the exact topics holding you back, not a generic lecture
                meant for everyone. As your mock-exam results come in, your
                study focus adjusts with them, so your time goes where it
                actually moves your score.
              </p>
            </div>
            <div className="lg:col-span-6">
              <img
                loading="lazy"
                src={tutoringImage}
                alt="Instructor giving a technician student custom 1-on-1 tutoring at a diagnostic bench in an automotive technology center"
                className="w-full aspect-[16/10] object-cover rounded-xl border border-slate-200"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-10">
            <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-2">
              <h3 className="font-display text-lg font-bold text-slate-900">
                Tailored classes
              </h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                A study plan shaped around your target certification, your
                experience, and your weak areas &mdash; not a one-size-fits-all
                syllabus.
              </p>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-2">
              <h3 className="font-display text-lg font-bold text-slate-900">
                Custom 1-on-1 tutoring
              </h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                One-on-one time with an instructor on the exact topics
                holding you back, at your pace, until they click.
              </p>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-2">
              <h3 className="font-display text-lg font-bold text-slate-900">
                Focus that adjusts
              </h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                Mock-exam results steer what you study next, so every week
                of your 12 to 16 week course targets the points you still
                need.
              </p>
            </div>
          </div>

          <div className="mt-14 space-y-2 max-w-2xl">
            <p className="text-xs font-mono uppercase tracking-wider text-amber-700 font-semibold">
              Course Pricing
            </p>
            <h2 className="font-display text-3xl sm:text-4xl font-bold text-slate-900">
              Tuition for Every ASE Series
            </h2>
            <p className="text-sm sm:text-base text-slate-600">
              Every course is tailored to you, with custom 1-on-1 tutoring
              available. Choose your series and enroll below.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 mt-8">
            {COURSE_PRICING.map((course) => (
              <article
                key={course.id}
                className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between gap-5"
              >
                <h3 className="font-display text-lg font-bold text-slate-900 leading-snug">
                  {course.name}
                </h3>
                <div className="flex items-end justify-between gap-4">
                  <p className="font-display text-3xl font-bold text-slate-900 tabular-nums">
                    {course.price}
                  </p>
                  <button
                    type="button"
                    onClick={() =>
                      handleSelectCourseForEnrollment(course.id)
                    }
                    className="px-4 py-2 text-xs font-semibold text-white bg-blue-900 rounded-lg hover:bg-blue-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Enroll
                  </button>
                </div>
              </article>
            ))}
          </div>
        </section>

        {/* Section 4: The 96.4% Pass-Rate Guarantee & Verified Graduate Outcomes */}
        <section
          id="guarantee"
          className="max-w-6xl mx-auto px-6 py-14 border-t border-slate-200"
        >
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
            {/* Left: Written Pass Guarantee */}
            <div className="lg:col-span-5 space-y-4">
              <div className="inline-flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-amber-700 font-semibold">
                <ShieldCheck className="w-4 h-4" />
                <span>Written Exam Pass Guarantee</span>
              </div>
              <h2 className="font-display text-3xl sm:text-4xl font-bold text-slate-900">
                Pass Your Official ASE Test — Or We Refund 100% of Tuition.
              </h2>
              <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
                We don’t sell passive video libraries. Our 12 to 16 week course structure is engineered around official ASE task lists. Complete the coursework and hit our mock-exam benchmark, and your pass is contractually backed.
              </p>
              <div className="pt-2">
                <a
                  href="#enroll"
                  className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-semibold text-white bg-slate-900 rounded-lg hover:bg-slate-800 transition-colors"
                >
                  <span>Lock In Your Guarantee</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </a>
              </div>
            </div>

            {/* Right: 3-Step Guarantee Mechanism */}
            <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl divide-y divide-slate-200">
              {PASS_GUARANTEE_STEPS.map((item) => (
                <div key={item.step} className="p-6 flex items-start gap-5">
                  <span className="font-display text-3xl font-bold text-amber-600 tabular-nums leading-none shrink-0">
                    {item.step}
                  </span>
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-lg font-bold text-slate-900">
                        {item.title}
                      </h3>
                      <span className="text-xs font-mono text-slate-500">
                        · {item.requirement}
                      </span>
                    </div>
                    <p className="text-sm text-slate-600 leading-relaxed">
                      {item.detail}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Adjacent Proof: Attributable Graduate Outcomes */}
          <div className="mt-12 pt-10 border-t border-slate-200">
            <h3 className="font-display text-2xl font-bold text-slate-900 mb-6">
              Verified Graduate Outcomes
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {GRADUATE_OUTCOMES.map((grad) => (
                <div
                  key={grad.name}
                  className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between space-y-4"
                >
                  <div className="space-y-3">
                    <p className="text-xs font-mono text-amber-700 font-semibold">
                      {grad.track}
                    </p>
                    <p className="text-xs text-slate-500">
                      <strong className="text-slate-700">Before:</strong>{' '}
                      {grad.before}
                    </p>
                    <p className="text-sm text-slate-800 leading-relaxed">
                      <strong className="text-slate-900">Outcome:</strong>{' '}
                      {grad.outcome}
                    </p>
                  </div>
                  <div className="pt-4 border-t border-slate-100">
                    <p className="text-sm font-bold text-slate-900">
                      {grad.name}
                    </p>
                    <p className="text-xs text-slate-600">{grad.role}</p>
                    <p className="text-xs text-slate-500">{grad.organization}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Section 4: Google Chat Study & Admissions Hub */}
        <section
          id="chat"
          className="max-w-6xl mx-auto px-6 py-14 border-t border-slate-200"
        >
          <div className="mb-8 space-y-2 max-w-2xl">
            <p className="text-xs font-mono uppercase tracking-wider text-amber-700 font-semibold">
              Google Workspace Integration
            </p>
            <h2 className="font-display text-3xl sm:text-4xl font-bold text-slate-900">
              Live Instructor &amp; Cohort Google Chat
            </h2>
            <p className="text-sm sm:text-base text-slate-600">
              Sign in with your Google Workspace account to join active ASE study rooms, review diagnostic threads, and message our certified instructors.
            </p>
          </div>

          <GoogleChatHub />
        </section>

        {/* Section 5: Interactive Enrollment & Tuition Registration */}
        <section
          id="enroll"
          className="max-w-6xl mx-auto px-6 py-14 border-t border-slate-200"
        >
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
            {/* Left: Enrollment Summary */}
            <div className="lg:col-span-5 space-y-5">
              <p className="text-xs font-mono uppercase tracking-wider text-amber-700 font-semibold">
                Cohort Registration
              </p>
              <h2 className="font-display text-3xl sm:text-4xl font-bold text-slate-900">
                Reserve Your Seat in the Next 12 to 16 Week Cohort
              </h2>
              <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
                Immediate access to all video modules, virtual diagnostic bay labs, and proctored ASE exam simulators upon registration.
              </p>

              <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
                <p className="text-xs font-mono uppercase text-slate-500">
                  Selected Course Summary
                </p>
                <p className="font-display text-xl font-bold text-slate-900">
                  {selectedCourse.name}
                </p>
                <div className="text-xs font-mono text-slate-600 flex flex-wrap gap-2 tabular-nums">
                  <span>12 to 16 Weeks</span>
                  <span>·</span>
                  <span>Tailored class · Custom 1-on-1 tutoring available</span>
                </div>
                <div className="pt-3 border-t border-slate-100 flex items-baseline justify-between">
                  <span className="text-xs text-slate-500">Tuition</span>
                  {selectedCourse.price ? (
                    <span className="font-display text-2xl font-bold text-slate-900 tabular-nums">
                      {selectedCourse.price}
                    </span>
                  ) : (
                    <span className="text-xs font-semibold text-blue-900">
                      Contact us for pricing
                    </span>
                  )}
                </div>
                <div className="flex items-baseline justify-between">
                  <span className="text-xs text-slate-500">
                    Guarantee Coverage
                  </span>
                  <span className="text-xs font-semibold font-mono text-slate-900">
                    100% Tuition-Back &amp; Retake Paid
                  </span>
                </div>
              </div>
            </div>

            {/* Right: Validated Enrollment Form */}
            <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6 sm:p-8">
              {submission ? (
                <div className="space-y-5 py-4">
                  <div className="flex items-center gap-3 text-emerald-700">
                    <CheckCircle2 className="w-7 h-7 shrink-0" />
                    <div>
                      <p className="text-xs font-mono uppercase tracking-wider">
                        Registration Confirmed · {submission.confirmationCode}
                      </p>
                      <h3 className="font-display text-2xl font-bold text-slate-900">
                        Welcome to Prodigy Pathways, {submission.fullName}
                      </h3>
                    </div>
                  </div>
                  <p className="text-sm text-slate-600">
                    Your seat and 100% Pass-Rate Guarantee agreement have been reserved. An onboarding packet and portal login link have been prepared for{' '}
                    <span className="font-semibold text-slate-900">
                      {submission.email}
                    </span>
                    .
                  </p>
                  <div className="bg-slate-50 border border-slate-200 rounded-lg p-4 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                    <div>
                      <span className="text-slate-500 block">
                        Certification Course
                      </span>
                      <span className="font-semibold text-slate-900">
                        {submission.trackTitle}
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-500 block">Tuition</span>
                      <span className="font-semibold text-slate-900">
                        {submission.tuition}
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-500 block">
                        Pass Guarantee
                      </span>
                      <span className="font-semibold font-mono text-slate-900">
                        100% Tuition-Back Included
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-500 block">
                        Experience Level
                      </span>
                      <span className="font-semibold text-slate-900">
                        {submission.experienceLevel}
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-500 block">
                        Contact Phone
                      </span>
                      <span className="font-semibold font-mono text-slate-900">
                        {submission.phone}
                      </span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSubmission(null)}
                    className="px-4 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors cursor-pointer"
                  >
                    Register Another Technician
                  </button>
                </div>
              ) : (
                <form onSubmit={handleEnrollmentSubmit} className="space-y-5">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label
                        htmlFor="enroll-name"
                        className="block text-xs font-semibold text-slate-700 mb-1.5"
                      >
                        Full Name
                      </label>
                      <input
                        id="enroll-name"
                        type="text"
                        required
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        placeholder="Jordan Alvarez"
                        className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:border-blue-900"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="enroll-email"
                        className="block text-xs font-semibold text-slate-700 mb-1.5"
                      >
                        Email Address
                      </label>
                      <input
                        id="enroll-email"
                        type="email"
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="jordan@shoptech.com"
                        className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:border-blue-900"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label
                        htmlFor="enroll-phone"
                        className="block text-xs font-semibold text-slate-700 mb-1.5"
                      >
                        Phone Number
                      </label>
                      <input
                        id="enroll-phone"
                        type="tel"
                        required
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="(555) 234-5678"
                        className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:border-blue-900"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="enroll-exp"
                        className="block text-xs font-semibold text-slate-700 mb-1.5"
                      >
                        Current Trade Experience
                      </label>
                      <select
                        id="enroll-exp"
                        value={experienceLevel}
                        onChange={(e) => setExperienceLevel(e.target.value)}
                        className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:border-blue-900"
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
                    <label
                      htmlFor="enroll-track"
                      className="block text-xs font-semibold text-slate-700 mb-1.5"
                    >
                      Certification Course
                    </label>
                    <select
                      id="enroll-track"
                      value={selectedCourseId}
                      onChange={(e) => setSelectedCourseId(e.target.value)}
                      className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:border-blue-900"
                    >
                      {ENROLLMENT_COURSES.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name}
                          {c.price ? ` — ${c.price}` : ' — Contact us for pricing'}
                        </option>
                      ))}
                    </select>
                  </div>

                  {formError && (
                    <p
                      role="alert"
                      className="text-xs font-semibold text-red-700 bg-red-50 border border-red-200 rounded-lg px-3.5 py-2.5"
                    >
                      {formError}
                    </p>
                  )}

                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="w-full py-3 px-6 text-sm font-semibold text-white bg-blue-900 rounded-lg hover:bg-blue-800 transition-colors cursor-pointer disabled:opacity-60 disabled:cursor-wait"
                  >
                    {isSubmitting
                      ? 'Sending…'
                      : 'Complete Enrollment & Activate Pass Guarantee'}
                  </button>
                </form>
              )}
            </div>
          </div>
        </section>
      </main>
      )}

      {/* Quiet Footer */}
      <footer className="border-t border-slate-200 bg-white">
        <div className="max-w-6xl mx-auto px-6 py-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
          <div className="flex items-center gap-3">
            <span className="font-display text-base font-bold text-slate-900">
              Prodigy Pathways
            </span>
            <span>·</span>
            <span>ASE Trade Certification Academy</span>
          </div>
          <div className="flex items-center gap-6">
            <a href="#programs" onClick={() => setView('home')} className="hover:text-slate-900">
              Programs
            </a>
            <a href="#pricing" onClick={() => setView('home')} className="hover:text-slate-900">
              Pricing
            </a>
            <a href="#guarantee" onClick={() => setView('home')} className="hover:text-slate-900">
              Pass Guarantee
            </a>
            <a href="#chat" onClick={() => setView('home')} className="hover:text-slate-900">
              Study Chat
            </a>
            <button type="button" onClick={() => setView('portal')} className="hover:text-slate-900 cursor-pointer">
              Student Login
            </button>
            <span>© {new Date().getFullYear()} Prodigy Pathways</span>
          </div>
        </div>
      </footer>

      {/* Syllabus Modal */}
      <CourseSyllabusModal
        track={inspectedTrack}
        onClose={() => setInspectedTrack(null)}
        onSelectForEnrollment={handleSelectTrackForEnrollment}
      />
    </div>
  );
}

export default App;
