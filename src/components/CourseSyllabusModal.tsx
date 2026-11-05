import React from 'react';
import { CheckCircle2, X } from 'lucide-react';
import { CertificationTrack } from '../data/courses';

interface CourseSyllabusModalProps {
  track: CertificationTrack | null;
  onClose: () => void;
  onSelectForEnrollment: (trackId: string) => void;
}

export const CourseSyllabusModal: React.FC<CourseSyllabusModalProps> = ({
  track,
  onClose,
  onSelectForEnrollment,
}) => {
  if (!track) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/60 flex items-center justify-center p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="syllabus-modal-title"
    >
      <div className="bg-white border border-slate-200 rounded-xl max-w-3xl w-full my-8 overflow-hidden shadow-2xl">
        {/* Top Bar */}
        <div className="px-6 py-5 border-b border-slate-200 flex items-start justify-between gap-4 bg-slate-50">
          <div>
            <p className="text-xs font-mono text-amber-700 font-semibold">
              {track.indexLabel}. {track.code} · {track.durationWeeks}-Week Structured Syllabus
            </p>
            <h3
              id="syllabus-modal-title"
              className="text-2xl sm:text-3xl font-bold text-slate-900 mt-1"
            >
              {track.title}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close syllabus"
            className="p-2 text-slate-500 hover:text-slate-900 rounded-lg hover:bg-slate-200/60 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 space-y-6 max-h-[75vh] overflow-y-auto">
          {/* Key Metrics Row */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pb-6 border-b border-slate-200">
            <div>
              <p className="text-xs text-slate-500">Verified Pass Rate</p>
              <p className="text-xl font-bold font-mono tabular-nums text-slate-900 mt-0.5">
                {track.passRate}
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Program Length</p>
              <p className="text-xl font-bold font-mono tabular-nums text-slate-900 mt-0.5">
                {track.durationWeeks} Weeks
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Hands-On Virtual Lab</p>
              <p className="text-xl font-bold font-mono tabular-nums text-slate-900 mt-0.5">
                {track.labHours} Hours
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Pass Benchmark</p>
              <p className="text-xl font-bold font-mono tabular-nums text-slate-900 mt-0.5">
                85%+ Mock Exam
              </p>
            </div>
          </div>

          {/* Certifications Covered */}
          <div>
            <h4 className="text-sm font-semibold text-slate-900 uppercase tracking-wider">
              Exams &amp; Credentials Covered
            </h4>
            <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-2">
              {track.certificationsCovered.map((cert) => (
                <div
                  key={cert}
                  className="flex items-center gap-2 text-sm text-slate-700"
                >
                  <CheckCircle2 className="w-4 h-4 text-amber-600 shrink-0" />
                  <span>{cert}</span>
                </div>
              ))}
            </div>
          </div>

          {/* 6-Week Course-Style Breakdown */}
          <div>
            <h4 className="text-sm font-semibold text-slate-900 uppercase tracking-wider mb-3">
              Week-by-Week Course Curriculum
            </h4>
            <div className="divide-y divide-slate-200 border border-slate-200 rounded-lg">
              {track.syllabus.map((item) => (
                <div key={item.week} className="p-4 space-y-1">
                  <div className="text-sm font-semibold text-slate-900">
                    Week {item.week}: {item.title}
                  </div>
                  <p className="text-sm text-slate-600">{item.outcome}</p>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-slate-200 bg-slate-50 flex flex-wrap items-center justify-between gap-4">
          <p className="text-xs text-slate-600">
            Backed by our 100% Tuition-Back &amp; Retake Fee Pass Guarantee.
          </p>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-100 transition-colors cursor-pointer"
            >
              Close
            </button>
            <button
              type="button"
              onClick={() => {
                onSelectForEnrollment(track.id);
                onClose();
              }}
              className="px-5 py-2 text-xs font-semibold text-white bg-blue-900 rounded-lg hover:bg-blue-800 transition-colors cursor-pointer"
            >
              Enroll in This Track
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
