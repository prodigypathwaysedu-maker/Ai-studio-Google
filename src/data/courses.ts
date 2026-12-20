import engineDiagnosticsImage from '../assets/images/course_engine_diagnostics_1793856287946.jpg';
import electricalHybridImage from '../assets/images/course_electrical_hybrid_1793856288449.jpg';
import dieselHeavyImage from '../assets/images/course_diesel_heavy_1793856288685.jpg';
import { serviceConsultantImage } from '../assets/serviceConsultantImage';

export interface SyllabusWeek {
  week: number;
  title: string;
  hours: string;
  outcome: string;
}

export interface CertificationTrack {
  id: string;
  indexLabel: string;
  code: string;
  category: 'ase-core' | 'hybrid-ev' | 'diesel';
  categoryLabel: string;
  title: string;
  summary: string;
  durationRange: string;
  labHours: number;
  passRate: string;
  tuitionFull: number;
  tuitionMonthly: number;
  imageUrl?: string;
  imageAlt?: string;
  featured?: boolean;
  certificationsCovered: string[];
  syllabus: SyllabusWeek[];
}

export const CERTIFICATION_TRACKS: CertificationTrack[] = [
  {
    id: 'master-ase',
    indexLabel: '01',
    code: 'ASE A1–A8',
    category: 'ase-core',
    categoryLabel: 'ASE Core',
    title: 'Master ASE A1–A8 Automotive Technician',
    summary:
      'Complete 12 to 16 week structured preparation covering Engine Repair, Automatic & Manual Transmissions, Suspension/Steering, Brakes, Electrical Systems, HVAC, and Engine Performance.',
    durationRange: '12 to 16',
    labHours: 48,
    passRate: '97.2%',
    tuitionFull: 1290,
    tuitionMonthly: 450,
    imageUrl: engineDiagnosticsImage,
    imageAlt: 'Automotive technician testing engine block with digital multimeter and torque wrench',
    featured: true,
    certificationsCovered: [
      'A1 Engine Repair',
      'A2 Automatic Transmission',
      'A3 Manual Drive Train',
      'A4 Suspension & Steering',
      'A5 Brakes',
      'A6 Electrical/Electronic',
      'A7 Heating & Air Conditioning',
      'A8 Engine Performance',
    ],
    syllabus: [
      {
        week: 1,
        title: 'Engine Mechanical & Valvetrain Diagnostics (A1)',
        hours: '8 hrs video · 8 hrs virtual bay',
        outcome: 'Compression, leak-down, timing geometry, and cylinder head metrology.',
      },
      {
        week: 2,
        title: 'Automatic & Manual Drivetrain Systems (A2 & A3)',
        hours: '8 hrs video · 8 hrs virtual bay',
        outcome: 'Hydraulic pressure testing, torque converter lockup, and clutch/differential rebuilds.',
      },
      {
        week: 3,
        title: 'Chassis, Steering Geometry & Hydraulic/ABS Brakes (A4 & A5)',
        hours: '7 hrs video · 8 hrs virtual bay',
        outcome: 'Four-wheel alignment angles, electronic stability control, and brake proportioning.',
      },
      {
        week: 4,
        title: 'Automotive Electrical, CAN-Bus & HVAC (A6 & A7)',
        hours: '9 hrs video · 8 hrs virtual bay',
        outcome: 'Voltage drop diagnostics, parasitic draw isolation, and R-1234yf refrigerant recovery.',
      },
      {
        week: 5,
        title: 'OBD-II Fuel Trim, Ignition & Emissions Performance (A8)',
        hours: '8 hrs video · 8 hrs virtual bay',
        outcome: 'Oscilloscope waveform analysis, wideband O2 interpretation, and misfire root-cause.',
      },
      {
        week: 6,
        title: 'Proctored ASE Full-Length Mock Exam Sprint',
        hours: '8 hrs timed exam simulations',
        outcome: 'Three 50-question timed proctored exams; 85%+ score unlocks Pass Guarantee.',
      },
    ],
  },
  {
    id: 'hybrid-ev-l3',
    indexLabel: '02',
    code: 'ASE L3 / High-Voltage',
    category: 'hybrid-ev',
    categoryLabel: 'Hybrid & EV',
    title: 'L3 Light Duty Hybrid & Electric Vehicle Specialist',
    summary:
      'High-voltage safety protocols, inverter/converter diagnostics, battery pack thermal management, and regenerative braking systems for modern electrified fleets.',
    durationRange: '12 to 16',
    labHours: 42,
    passRate: '96.8%',
    tuitionFull: 1150,
    tuitionMonthly: 395,
    imageUrl: electricalHybridImage,
    imageAlt: 'High-voltage hybrid and EV powertrain diagnostic bench with oscilloscope and insulated tools',
    certificationsCovered: [
      'L3 Hybrid/EV Specialist',
      'High-Voltage PPE & Lockout/Tagout',
      'Battery Management Systems (BMS)',
      '3-Phase Inverter Diagnostics',
    ],
    syllabus: [
      {
        week: 1,
        title: 'High-Voltage Safety, CAT III/IV Metering & PPE',
        hours: '6 hrs video · 7 hrs lab',
        outcome: 'Zero-energy verification, insulated tooling standards, and arc-flash mitigation.',
      },
      {
        week: 2,
        title: 'Lithium-Ion Pack Architecture & BMS Cell Balancing',
        hours: '7 hrs video · 7 hrs lab',
        outcome: 'State-of-health (SOH) testing, contactor welding faults, and isolation resistance.',
      },
      {
        week: 3,
        title: 'DC-DC Converters & 3-Phase Motor-Generator Inverters',
        hours: '8 hrs video · 7 hrs lab',
        outcome: 'IGBT switching waveforms, resolver calibration, and stator insulation testing.',
      },
      {
        week: 4,
        title: 'Thermal Management & Heat Pump Loops',
        hours: '6 hrs video · 7 hrs lab',
        outcome: 'Chiller valve diagnostics, battery coolant deaeration, and PTC heater circuits.',
      },
      {
        week: 5,
        title: 'Regenerative Braking & Blended Hydraulic Control',
        hours: '6 hrs video · 7 hrs lab',
        outcome: 'Stroke simulator calibration and deceleration torque blending.',
      },
      {
        week: 6,
        title: 'L3 Certification Mock Exam & Fault-Tree Drills',
        hours: '7 hrs timed exam simulations',
        outcome: 'Composite vehicle fault scenarios with 85%+ pass-guarantee benchmark.',
      },
    ],
  },
  {
    id: 'diesel-t1-t8',
    indexLabel: '03',
    code: 'ASE T1–T8 / Diesel',
    category: 'diesel',
    categoryLabel: 'Heavy Diesel',
    title: 'Medium & Heavy-Duty Diesel Master Track (T1–T8)',
    summary:
      'Commercial fleet and Class 8 diesel certification prep covering high-pressure common-rail fuel systems, aftertreatment (DPF/SCR), air brakes, and heavy drivetrains.',
    durationRange: '12 to 16',
    labHours: 52,
    passRate: '95.9%',
    tuitionFull: 1390,
    tuitionMonthly: 480,
    imageUrl: dieselHeavyImage,
    imageAlt: 'Heavy-duty commercial diesel engine and turbocharger assembly on industrial stand',
    certificationsCovered: [
      'T2 Diesel Engines',
      'T3 Drive Train',
      'T4 Brakes (Air & Hydraulic)',
      'T5 Suspension & Steering',
      'T6 Electrical/Electronic',
      'T8 Preventive Maintenance',
    ],
    syllabus: [
      {
        week: 1,
        title: 'Heavy Diesel Base Engine & Variable Geometry Turbos (T2)',
        hours: '9 hrs video · 9 hrs lab',
        outcome: 'Cylinder liner protrusion, injector return flow, and VGT actuator calibration.',
      },
      {
        week: 2,
        title: 'DPF, DOC & SCR Emissions Aftertreatment Systems',
        hours: '8 hrs video · 9 hrs lab',
        outcome: 'Differential pressure diagnostics, DEF dosing accuracy, and NOx sensor verification.',
      },
      {
        week: 3,
        title: 'Heavy-Duty Automated Manual & Allison Transmissions (T3)',
        hours: '8 hrs video · 8 hrs lab',
        outcome: 'PTO engagement, splitter/range air valves, and tandem axle lash.',
      },
      {
        week: 4,
        title: 'Commercial Air Brake Systems & ABS/ATC (T4)',
        hours: '8 hrs video · 9 hrs lab',
        outcome: 'Dual-circuit air supply timing, slack adjuster stroke, and modulator valves.',
      },
      {
        week: 5,
        title: 'J1939 Multiplexing & Heavy Electrical (T6 & T8)',
        hours: '8 hrs video · 9 hrs lab',
        outcome: 'Backbone termination resistance, starter/alternator load testing, and DOT PMI.',
      },
      {
        week: 6,
        title: 'T-Series Proctored Exam Readiness Sprint',
        hours: '8 hrs timed exam simulations',
        outcome: 'Full-length T2/T4/T6/T8 timed mock exams with 85%+ pass-guarantee threshold.',
      },
    ],
  },
  {
    id: 'ase-service-consultant',
    indexLabel: '04',
    code: 'ASE C1',
    category: 'ase-core',
    categoryLabel: 'ASE Core',
    title: 'Automotive Service Consultant (C1) & Shop Operations',
    summary:
      'Designed for lead technicians transitioning to service advising and shop management: technical triage, labor-time estimating, warranty compliance, and customer communication.',
    imageUrl: serviceConsultantImage,
    imageAlt: 'Automotive service consultant reviewing a digital vehicle inspection with a customer at the service counter',
    durationRange: '12 to 16',
    labHours: 36,
    passRate: '96.1%',
    tuitionFull: 890,
    tuitionMonthly: 310,
    certificationsCovered: [
      'C1 Automobile Service Consultant',
      'Technical Triage & Estimating',
      'Warranty & OEM Recall Compliance',
      'Digital Vehicle Inspection (DVI) Workflow',
    ],
    syllabus: [
      {
        week: 1,
        title: 'Symptom-Based Technical Triage & Intake Interviews',
        hours: '6 hrs video · 6 hrs roleplay lab',
        outcome: 'Translating customer drivability complaints into actionable technician work orders.',
      },
      {
        week: 2,
        title: 'Flat-Rate Labor Guides, Parts Matrix & Estimating',
        hours: '6 hrs video · 6 hrs lab',
        outcome: 'Accurate multi-line repair estimates, overlap labor rules, and OEM vs. aftermarket.',
      },
      {
        week: 3,
        title: 'Digital Vehicle Inspections (DVI) & Photo Documentation',
        hours: '6 hrs video · 6 hrs lab',
        outcome: 'Prioritizing safety-critical repairs vs. scheduled maintenance with clear evidence.',
      },
      {
        week: 4,
        title: 'Factory Warranty, Extended Service Contracts & Fleet Billing',
        hours: '6 hrs video · 6 hrs lab',
        outcome: 'Prior-authorization documentation, cause/correction narratives, and audit readiness.',
      },
      {
        week: 5,
        title: 'Shop Dispatch, Bay Utilization & Comeback Prevention',
        hours: '6 hrs video · 6 hrs lab',
        outcome: 'Balancing A/B/C-level technician dispatch and quality-control road test sign-offs.',
      },
      {
        week: 6,
        title: 'C1 Proctored Certification Exam Simulation',
        hours: '6 hrs timed exam simulations',
        outcome: 'Three timed C1 scenario exams; 85%+ score activates our 100% Pass Guarantee.',
      },
    ],
  },
];

export interface GuaranteeStep {
  step: string;
  title: string;
  requirement: string;
  detail: string;
}

export const PASS_GUARANTEE_STEPS: GuaranteeStep[] = [
  {
    step: '01',
    title: 'Complete All Structured Modules',
    requirement: '100% Video & Virtual Lab Completion',
    detail:
      'Work through every diagnostic lesson and interactive fault-tree lab at your own pace within 6 months of enrollment.',
  },
  {
    step: '02',
    title: 'Score 85%+ on 3 Proctored Mock Exams',
    requirement: 'Verified Exam Readiness Benchmark',
    detail:
      'Pass three full-length, timed ASE practice exams inside our testing portal with a score of 85% or higher.',
  },
  {
    step: '03',
    title: 'Pass Your Official Exam — Or We Pay',
    requirement: '100% Tuition Refund + Retake Fee Covered',
    detail:
      'If you meet steps 01 and 02 and do not pass your official ASE test on the first attempt, we refund 100% of your tuition and cover your next exam registration fee.',
  },
];

export interface GraduateOutcome {
  name: string;
  role: string;
  organization: string;
  track: string;
  before: string;
  outcome: string;
}

export const GRADUATE_OUTCOMES: GraduateOutcome[] = [
  {
    name: 'Marcus Delgado',
    role: 'Lead Diagnostic Technician (ASE Master A1–A8)',
    organization: 'Precision Fleet & Auto, Phoenix AZ',
    track: 'Master ASE A1–A8',
    before: 'Failed A6 Electrical and A8 Engine Performance twice using self-study books.',
    outcome: 'Passed all 8 exams on the first sitting after the final mock-exam sprints; promoted to Lead Diagnostician (+$14,500/yr).',
  },
  {
    name: 'Hannah Lindqvist',
    role: 'High-Voltage Fleet Specialist (ASE L3)',
    organization: 'Metro Transit EV Maintenance, Seattle WA',
    track: 'L3 Hybrid & EV Specialist',
    before: 'Generalist lube and brake tech looking to qualify for municipal EV fleet roles.',
    outcome: 'Scored 94% on the L3 certification exam in 5 weeks and secured a union fleet specialist position.',
  },
  {
    name: 'Devon Brooks',
    role: 'Senior Service Consultant (C1)',
    organization: 'Tri-County Commercial Diesel, Columbus OH',
    track: 'C1 & Diesel T2/T4',
    before: 'Transitioned from wrenching to the service desk without formal estimating or C1 credentials.',
    outcome: 'Passed C1 and T2/T4 back-to-back with 91% average score; cut shop comeback rate by 38%.',
  },
];
