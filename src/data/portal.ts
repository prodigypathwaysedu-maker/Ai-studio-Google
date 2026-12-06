/**
 * Prodigy Pathways — Student Portal content (A1–A8 Automotive).
 *
 * Ported from the Muse student-portal prototype (artifact
 * "prodigy-pathways-student-portal"). Verified counts from that prototype:
 * 22 lessons across 8 modules, 84 flashcards, 72 questions total
 * (42 practice-quiz questions + 30 mock-exam questions), 3 timed mock
 * exams with an 85% pass mark.
 *
 * Content provenance — read before editing:
 * - The lesson structure, durations and topics come from Adrian's Gemini
 *   Notebook "Automotive Diagnostic and Repair Mastery": Video Overview
 *   "Anatomy of the Engine Block" (8:20), Audio Overview "Diagnosing
 *   Interconnected Vehicle Network Faults" (21:03), the ASE A-Series
 *   Study Guide report, the Automotive Diagnostic & Fault Resolution
 *   Blueprint infographic, the course mind map, the Interactive
 *   Diagnostic Workbench simulator (5 DTC bays, incl. P0301, P0171,
 *   P0750), and the finished 15-slide deck.
 * - The actual video / audio / PDF files were NEVER exported from the
 *   notebook, so media lessons show an honest "export not uploaded yet"
 *   state. Study notes cover the same material in the meantime. Do not
 *   claim the video or audio file plays until it is uploaded.
 * - A3 / A4 / A7 material was generated from general ASE knowledge, not
 *   from a source PDF (Adrian authorised this on 2026-12-05). Those
 *   lessons are flagged `reviewPending` and labelled in the UI as
 *   "general ASE knowledge — review pending". They need Adrian's accuracy
 *   review before students rely on them.
 * - Flashcard and quiz wording below is practice content written from the
 *   standard ASE task lists for this port (the NotebookLM exports — 60
 *   original cards, 12-question quiz, plus 60 A3/A4/A7 cards and a
 *   30-question quiz — are the source of truth to swap in once exported).
 *   Do not present these items as verbatim NotebookLM output.
 */

export type LessonKind =
  | 'video'
  | 'audio'
  | 'guide'
  | 'infographic'
  | 'simulator'
  | 'flashcards'
  | 'quiz'
  | 'slides';

export interface StudySection {
  heading: string;
  body: string;
}

export interface SimulatorBay {
  id: string;
  title: string;
  areas: string;
  dtc: string | null;
  symptom: string;
  options: string[];
  answer: number;
  diagnosis: string;
}

export interface PortalLesson {
  id: string;
  kind: LessonKind;
  title: string;
  duration: string;
  description: string;
  /** e.g. "Video Overview · 8:20". Shown with the media-not-uploaded state. */
  mediaLabel?: string;
  mediaType?: 'video' | 'audio' | 'pdf';
  sections?: StudySection[];
  bullets?: string[];
  /** Slide titles for the deck lesson (verified 15-slide outline). */
  slideTitles?: string[];
  simulatorBays?: SimulatorBay[];
  flashcardDeckId?: string;
  quizId?: string;
  /** A3/A4/A7 general-knowledge material — accuracy review pending. */
  reviewPending?: boolean;
}

export interface PortalModule {
  id: string;
  code: string;
  title: string;
  summary: string;
  reviewPending?: boolean;
  lessons: PortalLesson[];
}

export interface Flashcard {
  id: string;
  deckId: string;
  front: string;
  back: string;
}

export interface QuizQuestion {
  id: string;
  question: string;
  options: string[];
  answer: number;
  explanation: string;
}

export interface PracticeQuiz {
  id: string;
  title: string;
  questions: QuizQuestion[];
}

export interface MockExam {
  id: string;
  title: string;
  areas: string;
  minutes: number;
  passMark: number;
  questions: QuizQuestion[];
}

/* ------------------------------------------------------------------ */
/* Flashcards — 84 total: 24 original (A1/A2/A5/A6, 6 each) + 60 new  */
/* A3/A4/A7 (20 each).                                                 */
/* ------------------------------------------------------------------ */

export const FLASHCARDS: Flashcard[] = [
  // --- A1 Engine Repair (original deck, 6 cards) ---
  { id: 'a1-f1', deckId: 'a1-deck', front: 'How is cylinder bore wear measured?', back: 'With a dial bore gauge, measured at the top, middle and bottom of the bore and in two directions (parallel and perpendicular to the crankshaft) to check taper and out-of-round.' },
  { id: 'a1-f2', deckId: 'a1-deck', front: 'What does a low compression reading on one cylinder usually point to?', back: 'A leaking valve, worn rings, a blown head gasket or a cracked head. A wet compression test (oil in the cylinder) helps separate ring wear from valve leakage.' },
  { id: 'a1-f3', deckId: 'a1-deck', front: 'What is the purpose of a leak-down test?', back: 'It pressurises a cylinder at TDC and measures how much air escapes — and where it escapes (intake, exhaust, crankcase, cooling system) — to pinpoint the leak source.' },
  { id: 'a1-f4', deckId: 'a1-deck', front: 'Why is valve timing checked after a timing-chain job?', back: 'A chain one tooth off changes valve overlap and cam timing, causing low power, misfires and possible valve-to-piston contact on interference engines.' },
  { id: 'a1-f5', deckId: 'a1-deck', front: 'What is cylinder-head warpage checked with?', back: 'A precision straightedge and feeler gauge across the deck surface in several directions, compared with the manufacturer’s maximum warpage specification.' },
  { id: 'a1-f6', deckId: 'a1-deck', front: 'What does excessive crankshaft end play indicate?', back: 'Worn thrust bearings. It is measured with a dial indicator while prying the crankshaft fore and aft.' },
  // --- A2 Automatic Transmission (original deck, 6 cards) ---
  { id: 'a2-f1', deckId: 'a2-deck', front: 'What does a torque converter lock-up clutch do?', back: 'It mechanically couples the engine to the transmission input shaft at cruising speed, eliminating slip and improving fuel economy.' },
  { id: 'a2-f2', deckId: 'a2-deck', front: 'What is checked first on a transmission with delayed engagement?', back: 'Fluid level and condition. Low or burnt fluid causes delayed engagement, slipping and overheating before any electronic fault is suspected.' },
  { id: 'a2-f3', deckId: 'a2-deck', front: 'What does a line-pressure test tell you?', back: 'Whether the pump, pressure regulator and valve body can build the hydraulic pressure needed for clutch and band application in each gear range.' },
  { id: 'a2-f4', deckId: 'a2-deck', front: 'What is a stall test used for?', back: 'To check torque-converter and engine performance: stall speed too high points to slipping clutches or a faulty converter; too low points to a weak engine or a converter fault.' },
  { id: 'a2-f5', deckId: 'a2-deck', front: 'What causes a shift solenoid code such as P0750?', back: 'An electrical fault in the shift-solenoid circuit — open or shorted solenoid, damaged wiring, or a faulty solenoid driver in the control module.' },
  { id: 'a2-f6', deckId: 'a2-deck', front: 'Why is transmission fluid colour and smell checked?', back: 'Bright red, clean fluid is normal. Dark brown or black fluid with a burnt smell indicates overheated clutches and internal wear.' },
  // --- A5 Brakes (original deck, 6 cards, shown inside the A5 guide) ---
  { id: 'a5-f1', deckId: 'a5-deck', front: 'What does brake fluid do besides transmit pressure?', back: 'It lubricates seals and moving parts, protects against corrosion, and must resist boiling — which is why its DOT rating and moisture content matter.' },
  { id: 'a5-f2', deckId: 'a5-deck', front: 'What is the first check for a low, spongy brake pedal?', back: 'Fluid level and air in the hydraulic system. Air compresses, so a spongy pedal usually means the system needs bleeding after a leak or repair.' },
  { id: 'a5-f3', deckId: 'a5-deck', front: 'How does ABS preserve steering control during hard braking?', back: 'It modulates pressure at each wheel to prevent lock-up, so the tyres keep rolling and the driver can still steer around an obstacle.' },
  { id: 'a5-f4', deckId: 'a5-deck', front: 'What is measured when checking a brake rotor?', back: 'Thickness (against minimum-thickness spec), lateral runout with a dial indicator, and surface condition — scoring, heat spots and rust.' },
  { id: 'a5-f5', deckId: 'a5-deck', front: 'What does a stuck caliper slide pin cause?', back: 'Uneven pad wear, a pull to one side, and overheating on the affected wheel. The pins must move freely and be lubricated with brake-safe grease.' },
  { id: 'a5-f6', deckId: 'a5-deck', front: 'Why is the master cylinder reservoir level checked with the cap on?', back: 'Brake fluid is hygroscopic — it absorbs moisture from the air, which lowers its boiling point and causes internal corrosion.' },
  // --- A6 Electrical (original deck, 6 cards) ---
  { id: 'a6-f1', deckId: 'a6-deck', front: 'What is a voltage-drop test used for?', back: 'To find unwanted resistance in a live circuit: a high voltage drop across a connection or cable means resistance there, even when the circuit looks intact at rest.' },
  { id: 'a6-f2', deckId: 'a6-deck', front: 'What causes parasitic battery draw?', back: 'A module, relay or accessory that stays powered after shut-down. It is found by measuring draw with an ammeter and pulling fuses one at a time.' },
  { id: 'a6-f3', deckId: 'a6-deck', front: 'What resistance should a healthy CAN bus show at the DLC?', back: 'About 60 ohms between CAN-H and CAN-L — two 120-ohm terminating resistors in parallel. Roughly 120 ohms means one resistor is missing; near 0 means a short.' },
  { id: 'a6-f4', deckId: 'a6-deck', front: 'What does a scan tool DTC tell you — and what does it not?', back: 'It tells you which circuit or system the control module flagged, not which part failed. Diagnosis still requires testing the circuit, not just replacing the named part.' },
  { id: 'a6-f5', deckId: 'a6-deck', front: 'How is a charging system tested?', back: 'Battery state of charge first, then charging voltage under load (typically 13.5–14.8 V), alternator output current, and belt/connection condition.' },
  { id: 'a6-f6', deckId: 'a6-deck', front: 'What is the sensor-actuator loop?', back: 'Sensors report conditions to the control module, the module decides, and actuators carry out the command — a fault anywhere in the loop changes the outcome.' },
];

export const A3_FLASHCARDS: Flashcard[] = [
  { id: 'a3-f1', deckId: 'a3-deck', front: 'What are the primary causes of clutch slipping?', back: 'Worn clutch disc lining, a weak or damaged pressure plate, oil contamination on the friction surfaces, or a clutch linkage that does not fully release.' },
  { id: 'a3-f2', deckId: 'a3-deck', front: 'What causes clutch chatter on take-off?', back: 'Oil or grease on the disc, a glazed or warped flywheel, worn engine or transmission mounts, or a damaged clutch disc with broken damper springs.' },
  { id: 'a3-f3', deckId: 'a3-deck', front: 'What do worn synchronizer blocker rings cause?', back: 'Gear clash and hard shifting — the blocker ring can no longer match gear speeds before engagement, so the gears grind.' },
  { id: 'a3-f4', deckId: 'a3-deck', front: 'What is checked when a manual transmission pops out of gear?', back: 'Worn synchronizer hubs and sleeves, bent shift forks, worn detent springs, and excessive end play in the mainshaft.' },
  { id: 'a3-f5', deckId: 'a3-deck', front: 'Why must driveshaft yokes be in phase?', back: 'Out-of-phase yokes cause the driveshaft to speed up and slow down twice per revolution, producing a vibration that increases with road speed.' },
  { id: 'a3-f6', deckId: 'a3-deck', front: 'What does a worn U-joint feel like?', back: 'A clunk on take-off or when shifting between drive and reverse, and a vibration at speed. Worn slip-yoke splines cause a similar clunk.' },
  { id: 'a3-f7', deckId: 'a3-deck', front: 'What is a CV joint’s job?', back: 'To transmit torque through a changing angle at constant velocity — used on front-wheel-drive axles so the wheel can steer and move with the suspension without vibration.' },
  { id: 'a3-f8', deckId: 'a3-deck', front: 'What does a torn CV boot lead to?', back: 'Loss of grease and entry of dirt and water, which rapidly wears the joint and causes clicking on turns.' },
  { id: 'a3-f9', deckId: 'a3-deck', front: 'What is ring-and-pinion backlash?', back: 'The clearance between the ring gear and pinion teeth, measured with a dial indicator. Too little causes noise and overheating; too much causes clunking.' },
  { id: 'a3-f10', deckId: 'a3-deck', front: 'How is a differential gear pattern checked?', back: 'With gear-marking compound: the contact pattern on the ring-gear teeth shows whether pinion depth and backlash are set correctly.' },
  { id: 'a3-f11', deckId: 'a3-deck', front: 'What does a limited-slip differential do?', back: 'It sends torque to the wheel with grip when one wheel slips, using clutch packs or a gear arrangement instead of an open differential.' },
  { id: 'a3-f12', deckId: 'a3-deck', front: 'What causes differential whine that changes with speed?', back: 'Worn or incorrectly set ring-and-pinion gears, or worn pinion bearings. The pitch usually follows vehicle speed, not engine speed.' },
  { id: 'a3-f13', deckId: 'a3-deck', front: 'Why does a 4WD vehicle bind on dry pavement?', back: 'In part-time 4WD the front and rear axles are locked together, so they cannot turn at different speeds in a turn — the drivetrain winds up and binds.' },
  { id: 'a3-f14', deckId: 'a3-deck', front: 'What does a transfer case do?', back: 'It splits engine torque between the front and rear axles and provides low range for off-road use.' },
  { id: 'a3-f15', deckId: 'a3-deck', front: 'What is checked first for a manual transmission that is hard to shift?', back: 'Clutch release — a clutch that does not fully disengage (worn disc, air in a hydraulic system, misadjusted linkage) makes every gear hard to select.' },
  { id: 'a3-f16', deckId: 'a3-deck', front: 'What is the purpose of a pilot bearing?', back: 'It supports the transmission input shaft in the crankshaft and lets the input shaft spin independently of the engine when the clutch is disengaged.' },
  { id: 'a3-f17', deckId: 'a3-deck', front: 'What does a noisy release (throw-out) bearing sound like?', back: 'A whirring or growling noise with the clutch pedal pressed, which stops when the pedal is released.' },
  { id: 'a3-f18', deckId: 'a3-deck', front: 'Why is flywheel runout measured before fitting a new clutch?', back: 'Excessive runout causes clutch chatter and uneven disc wear. The flywheel should also be resurfaced or replaced if it is glazed, cracked or heat-checked.' },
  { id: 'a3-f19', deckId: 'a3-deck', front: 'What is the difference between a transaxle and a transmission?', back: 'A transaxle combines the transmission and the differential/final drive in one housing, used on front-wheel-drive vehicles.' },
  { id: 'a3-f20', deckId: 'a3-deck', front: 'What does axle shaft end play affect?', back: 'Too much end play causes noise and seal wear; too little causes binding. It is set with shims or a C-clip and measured with a dial indicator.' },
];

export const A4_FLASHCARDS: Flashcard[] = [
  { id: 'a4-f1', deckId: 'a4-deck', front: 'What is the correct lug nut torque pattern?', back: 'A star (criss-cross) pattern, tightened in stages to the manufacturer’s torque specification, to seat the wheel evenly and avoid rotor distortion.' },
  { id: 'a4-f2', deckId: 'a4-deck', front: 'What does excessive positive camber cause?', back: 'Wear on the outer edge of the tyre and a pull to the side with the most positive camber.' },
  { id: 'a4-f3', deckId: 'a4-deck', front: 'What does caster affect?', back: 'Steering stability and return-to-centre. Positive caster tilts the steering axis so the wheel trails behind it, keeping the vehicle tracking straight.' },
  { id: 'a4-f4', deckId: 'a4-deck', front: 'What does incorrect toe cause?', back: 'Rapid tyre wear — toe-in scrubs the outer edges, toe-out scrubs the inner edges — and a steering wheel that is off-centre.' },
  { id: 'a4-f5', deckId: 'a4-deck', front: 'What is SAI (steering axis inclination)?', back: 'The inward tilt of the steering axis at the top. It works with caster to return the steering wheel to centre and to offset road forces.' },
  { id: 'a4-f6', deckId: 'a4-deck', front: 'What is scrub radius?', back: 'The distance between where the steering axis meets the road and the centre of the tyre contact patch. It affects steering effort and how braking forces feed back to the wheel.' },
  { id: 'a4-f7', deckId: 'a4-deck', front: 'How is a worn ball joint checked?', back: 'By loading the joint and measuring movement with a dial indicator, or by checking for play with a pry bar — compare with the manufacturer’s maximum allowable movement.' },
  { id: 'a4-f8', deckId: 'a4-deck', front: 'What does a worn tie-rod end cause?', back: 'Loose steering, uneven tyre wear, and a clunk over bumps. It is checked by shaking the wheel at 3 and 9 o’clock and feeling for play.' },
  { id: 'a4-f9', deckId: 'a4-deck', front: 'What is the difference between a shock absorber and a strut?', back: 'A shock only damps spring movement. A strut also carries the suspension load and is part of the steering geometry, so it must be aligned after replacement.' },
  { id: 'a4-f10', deckId: 'a4-deck', front: 'What does a bounce test tell you?', back: 'Whether the dampers control spring oscillation: the vehicle should settle in one to two bounces. More than that means worn shocks or struts.' },
  { id: 'a4-f11', deckId: 'a4-deck', front: 'What is checked first for a power-steering whine?', back: 'Fluid level and condition, belt tension, and air in the system. Low fluid lets the pump cavitate and whine, especially at full lock.' },
  { id: 'a4-f12', deckId: 'a4-deck', front: 'How is electric power steering (EPS) diagnosed?', back: 'Scan for DTCs first, then check power and ground at the EPS module, steering-angle sensor data, and torque-sensor readings before replacing parts.' },
  { id: 'a4-f13', deckId: 'a4-deck', front: 'What does a four-wheel alignment measure?', back: 'Camber, caster and toe at all four wheels, plus thrust angle — whether the rear axle points straight ahead relative to the vehicle centreline.' },
  { id: 'a4-f14', deckId: 'a4-deck', front: 'What is thrust angle?', back: 'The angle between the rear axle’s direction of travel and the vehicle centreline. A wrong thrust angle makes the vehicle dog-track and the steering wheel sit off-centre.' },
  { id: 'a4-f15', deckId: 'a4-deck', front: 'What causes a steering pull?', back: 'Uneven tyre pressure or wear, a dragging brake, incorrect alignment angles, or a faulty steering component on one side.' },
  { id: 'a4-f16', deckId: 'a4-deck', front: 'What is the purpose of a stabiliser (sway) bar?', back: 'To reduce body roll in corners by linking the left and right suspension, transferring load from the loaded side to the unloaded side.' },
  { id: 'a4-f17', deckId: 'a4-deck', front: 'What does a broken coil spring cause?', back: 'A sagging corner, a clunk over bumps, and uneven tyre wear. A broken spring must be replaced in pairs on the same axle.' },
  { id: 'a4-f18', deckId: 'a4-deck', front: 'Why is wheel balance checked after a vibration complaint?', back: 'An out-of-balance wheel vibrates at a speed-related frequency, felt through the steering wheel (front) or the seat/floor (rear).' },
  { id: 'a4-f19', deckId: 'a4-deck', front: 'What is a steering-angle sensor used for?', back: 'It tells the stability-control and EPS systems where the driver is pointing the wheels, so they can compare it with what the vehicle is actually doing.' },
  { id: 'a4-f20', deckId: 'a4-deck', front: 'What should be checked after any steering or suspension repair?', back: 'A wheel alignment, a road test, and a check that the steering wheel is centred and the vehicle tracks straight.' },
];

export const A7_FLASHCARDS: Flashcard[] = [
  { id: 'a7-f1', deckId: 'a7-deck', front: 'What are the four stages of the refrigeration cycle?', back: 'Compression, condensation, expansion (metering) and evaporation. Refrigerant absorbs heat in the evaporator and releases it in the condenser.' },
  { id: 'a7-f2', deckId: 'a7-deck', front: 'What does the compressor do in an A/C system?', back: 'It compresses low-pressure refrigerant vapour into a high-pressure, high-temperature vapour so it can condense and release heat.' },
  { id: 'a7-f3', deckId: 'a7-deck', front: 'What is the condenser’s job?', back: 'To release heat from the refrigerant to the outside air, turning high-pressure vapour into high-pressure liquid.' },
  { id: 'a7-f4', deckId: 'a7-deck', front: 'What does the expansion valve or orifice tube do?', back: 'It meters refrigerant into the evaporator and drops its pressure, so it boils at a low temperature and absorbs heat from the cabin air.' },
  { id: 'a7-f5', deckId: 'a7-deck', front: 'What does the evaporator do?', back: 'It absorbs heat from the cabin air into the cold, low-pressure refrigerant, cooling the air blown into the vehicle.' },
  { id: 'a7-f6', deckId: 'a7-deck', front: 'What do manifold gauge readings tell you?', back: 'High- and low-side pressures together show system health: a low charge, a blocked orifice, a weak compressor or a stuck expansion valve each give a distinct pressure pattern.' },
  { id: 'a7-f7', deckId: 'a7-deck', front: 'What does EPA Section 609 require?', back: 'Technicians who service motor-vehicle A/C systems must be certified, must recover refrigerant rather than venting it, and must use approved recovery equipment.' },
  { id: 'a7-f8', deckId: 'a7-deck', front: 'What is a safety precaution for R-1234yf?', back: 'It is mildly flammable — keep it away from ignition sources, use only approved equipment and fittings, and never mix it with R-134a.' },
  { id: 'a7-f9', deckId: 'a7-deck', front: 'What does the heater core do?', back: 'It is a small radiator that uses hot engine coolant to warm the air blown into the cabin.' },
  { id: 'a7-f10', deckId: 'a7-deck', front: 'What causes weak heat from the vents?', back: 'Low coolant level, a stuck-open thermostat, a blocked heater core, or a faulty blend door that is not routing air through the heater core.' },
  { id: 'a7-f11', deckId: 'a7-deck', front: 'What is a blend door actuator?', back: 'A small motor that moves the blend door to mix hot and cold air. A failed actuator causes one-sided or stuck temperatures and often needs calibration/relearn after replacement.' },
  { id: 'a7-f12', deckId: 'a7-deck', front: 'What does the blower motor resistor control?', back: 'Fan speed on manual systems — different resistances give different speeds. A failed resistor usually leaves only the highest speed working.' },
  { id: 'a7-f13', deckId: 'a7-deck', front: 'What is the receiver-drier / accumulator for?', back: 'It stores refrigerant, filters debris and absorbs moisture with a desiccant, protecting the compressor and expansion device.' },
  { id: 'a7-f14', deckId: 'a7-deck', front: 'How is an A/C leak found?', back: 'With an electronic leak detector, UV dye and a UV light, or nitrogen pressure testing. Common leak points are O-rings, hose crimps and the condenser.' },
  { id: 'a7-f15', deckId: 'a7-deck', front: 'What does a frozen evaporator indicate?', back: 'Restricted airflow (dirty cabin filter, weak blower) or a low refrigerant charge — the evaporator gets too cold and ices up.' },
  { id: 'a7-f16', deckId: 'a7-deck', front: 'What is the difference between R-134a and R-1234yf?', back: 'R-1234yf has a much lower global-warming potential and is mildly flammable; the two refrigerants and their service fittings are not interchangeable.' },
  { id: 'a7-f17', deckId: 'a7-deck', front: 'What does the A/C pressure switch do?', back: 'It protects the compressor — cutting it out if pressure is too low (low charge) or too high (blocked condenser, overcharge).' },
  { id: 'a7-f18', deckId: 'a7-deck', front: 'What is electronic climate control?', back: 'An automatic system that uses cabin, ambient and sun-load sensors to hold a set temperature, controlling the blend door, blower and compressor itself.' },
  { id: 'a7-f19', deckId: 'a7-deck', front: 'Why is the system evacuated before recharging?', back: 'To remove air and moisture, which cause poor cooling, high pressures and internal corrosion. The system is held under vacuum to check for leaks before charging.' },
  { id: 'a7-f20', deckId: 'a7-deck', front: 'What is checked first when the A/C blows warm?', back: 'Compressor engagement and refrigerant pressures. If the compressor does not engage, check power, the clutch relay, pressure switches and fuses before suspecting the compressor.' },
];

export const ALL_FLASHCARDS: Flashcard[] = [...FLASHCARDS, ...A3_FLASHCARDS, ...A4_FLASHCARDS, ...A7_FLASHCARDS];

/* ------------------------------------------------------------------ */
/* Practice quizzes — 42 questions: original 12-question A-Series    */
/* quiz + 30 A3/A4/A7 questions (10 per area).                        */
/* ------------------------------------------------------------------ */

export const PRACTICE_QUIZZES: PracticeQuiz[] = [
  {
    id: 'a-series-quiz',
    title: 'A-Series Practice Quiz',
    questions: [
      { id: 'q1', question: 'An engine has a severe misfire on one cylinder and a timing-related fault after a timing-chain replacement. What should be checked first?', options: ['Fuel injector flow rate', 'Camshaft-to-crankshaft timing alignment', 'Exhaust back pressure', 'Oil viscosity grade'], answer: 1, explanation: 'A chain installed one tooth off changes valve timing, causing a misfire and poor performance. Verify timing marks before testing fuel or exhaust.' },
      { id: 'q2', question: 'A compression test shows 90 psi on one cylinder and 150 psi on the others. A wet test raises the low cylinder to 145 psi. What does this indicate?', options: ['A burnt exhaust valve', 'Worn piston rings', 'A blown head gasket between cylinders', 'A cracked cylinder head'], answer: 1, explanation: 'Oil temporarily seals worn rings, so a wet test that raises compression points to ring wear rather than a valve fault.' },
      { id: 'q3', question: 'An automatic transmission slips in third gear only. Fluid is at the correct level and smells normal. What is the most likely cause?', options: ['A failed torque converter', 'A worn third-gear clutch pack', 'A faulty transmission mount', 'Low engine coolant'], answer: 1, explanation: 'Slip in one gear with correct fluid points to the clutch pack for that gear, not the converter or fluid.' },
      { id: 'q4', question: 'A scan tool shows DTC P0750, Shift Solenoid A malfunction. What is the correct first step?', options: ['Replace the transmission', 'Test the solenoid circuit — resistance, power and ground', 'Flush the transmission fluid', 'Replace the torque converter'], answer: 1, explanation: 'A solenoid code flags the circuit, not the part. Test the solenoid and its wiring before replacing anything.' },
      { id: 'q5', question: 'The brake pedal is low and spongy after a caliper replacement. What is the most likely cause?', options: ['Worn brake pads', 'Air in the hydraulic system', 'A faulty brake light switch', 'A seized parking-brake cable'], answer: 1, explanation: 'Air compresses, so a spongy pedal after opening the hydraulic system usually means it needs bleeding.' },
      { id: 'q6', question: 'An ABS warning light is on and the scan tool shows a front wheel-speed sensor fault. What should be checked first?', options: ['The brake master cylinder', 'Sensor air gap, wiring and the tone ring for damage', 'The brake pads', 'The power steering pump'], answer: 1, explanation: 'Wheel-speed sensor faults are usually the sensor, its wiring or a damaged tone ring — check those before replacing the ABS module.' },
      { id: 'q7', question: 'A voltage-drop test across a starter cable shows 1.8 V while cranking. What does this mean?', options: ['The cable is in good condition', 'There is excessive resistance in the cable or its connections', 'The battery is fully charged', 'The starter motor is shorted'], answer: 1, explanation: 'More than about 0.5 V drop across a high-current cable means unwanted resistance — a corroded connection or damaged cable.' },
      { id: 'q8', question: 'A vehicle has a 0.4 A parasitic draw with everything off. How is the source found?', options: ['Replace the battery', 'Measure draw with an ammeter and remove fuses one at a time', 'Jump-start the vehicle', 'Disconnect the alternator only'], answer: 1, explanation: 'Pulling fuses one at a time while watching the ammeter isolates the circuit that stays powered.' },
      { id: 'q9', question: 'Fuel trims show long-term trim of +18% at idle but near 0% at cruise. What is the most likely cause?', options: ['A faulty fuel pump', 'A vacuum leak after the MAF sensor', 'A clogged fuel filter', 'A weak ignition coil'], answer: 1, explanation: 'A vacuum leak adds unmetered air, which matters most at idle when total airflow is low; at cruise the leak is a smaller share of airflow.' },
      { id: 'q10', question: 'A CAN bus measures 120 ohms at the diagnostic connector. What does this indicate?', options: ['The bus is healthy', 'One 120-ohm terminating resistor is missing', 'The bus is shorted', 'The scan tool is faulty'], answer: 1, explanation: 'A healthy bus reads about 60 ohms (two 120-ohm resistors in parallel). 120 ohms means one resistor is open or disconnected.' },
      { id: 'q11', question: 'An engine cranks but will not start, and there is no spark and no injector pulse. What do these share?', options: ['The fuel pump relay', 'The crankshaft position sensor signal', 'The throttle position sensor', 'The oxygen sensor'], answer: 1, explanation: 'The PCM needs the crankshaft position signal to time both spark and injection. No signal means neither happens.' },
      { id: 'q12', question: 'A cylinder bore measures 0.006 in. of taper. The specification allows 0.003 in. What is the correct repair?', options: ['Fit new piston rings only', 'Rebore the cylinder and fit oversize pistons', 'Hone the cylinder only', 'Replace the cylinder head'], answer: 1, explanation: 'Taper beyond specification cannot be corrected by honing or new rings — the bore must be rebored and fitted with oversize pistons.' },
    ],
  },
  {
    id: 'a3-quiz',
    title: 'A3 Manual Drive Train Practice Quiz',
    questions: [
      { id: 'a3-q1', question: 'A vehicle has a severe shudder on clutch take-off. What is the most likely cause?', options: ['A worn synchronizer', 'Oil contamination on the clutch disc or a warped flywheel', 'A faulty release bearing', 'Low transmission fluid'], answer: 1, explanation: 'Shudder on take-off is classic clutch contamination or a warped flywheel — the disc grabs and releases unevenly.' },
      { id: 'a3-q2', question: 'Gears clash when shifting into second. All other gears shift smoothly. What is the most likely cause?', options: ['A worn clutch disc', 'Worn second-gear synchronizer blocker rings', 'Low gear oil', 'A bent shift fork for reverse'], answer: 1, explanation: 'Clash in one gear only points to that gear’s synchronizer — the blocker ring can no longer match speeds before engagement.' },
      { id: 'a3-q3', question: 'A driveshaft vibration increases with road speed after the shaft was removed and refitted. What should be checked first?', options: ['Wheel balance', 'Whether the driveshaft yokes are in phase', 'Engine mounts', 'Tyre pressure'], answer: 1, explanation: 'Out-of-phase yokes make the shaft speed up and slow down twice per revolution, causing a speed-related vibration.' },
      { id: 'a3-q4', question: 'A clunk is heard on take-off and when shifting between drive and reverse. What is the most likely cause?', options: ['Worn U-joints or slip-yoke splines', 'A faulty speedometer cable', 'Worn engine mounts only', 'Low differential oil level only'], answer: 0, explanation: 'Play in a U-joint or the slip yoke shows up as a clunk when torque reverses direction.' },
      { id: 'a3-q5', question: 'A front-wheel-drive car clicks on sharp turns. What is the most likely cause?', options: ['A worn wheel bearing', 'A worn outer CV joint', 'A faulty tie-rod end', 'Low power-steering fluid'], answer: 1, explanation: 'Clicking on turns is the classic symptom of a worn outer constant-velocity joint, usually after the boot tore and lost grease.' },
      { id: 'a3-q6', question: 'A manual transmission pops out of third gear under load. What should be inspected?', options: ['The clutch master cylinder', 'Synchronizer hub and sleeve, shift fork and detent springs', 'The speedometer drive gear', 'The reverse light switch'], answer: 1, explanation: 'Popping out of gear is caused by worn engagement teeth, a bent fork or weak detents that cannot hold the gear engaged.' },
      { id: 'a3-q7', question: 'Ring-and-pinion backlash measures 0.020 in.; specification is 0.006–0.010 in. What will the driver notice?', options: ['A whine on deceleration only', 'A clunk when torque changes direction', 'A pull to one side', 'Overheating brakes'], answer: 1, explanation: 'Excessive backlash lets the gears slam across the clearance each time torque reverses, producing a clunk.' },
      { id: 'a3-q8', question: 'A 4WD vehicle binds and hops in tight turns on dry pavement. What is the cause?', options: ['A faulty transfer-case motor', 'Part-time 4WD engaged on a high-grip surface', 'Worn front wheel bearings', 'Low tyre pressure'], answer: 1, explanation: 'Part-time 4WD locks the axles together, so they cannot turn at different speeds in a turn — the drivetrain winds up and binds.' },
      { id: 'a3-q9', question: 'A clutch pedal is hard to press and the clutch drags. What is the most likely cause?', options: ['A worn pilot bearing', 'A binding clutch release mechanism or a failed hydraulic system', 'A glazed flywheel', 'Worn synchronizers'], answer: 1, explanation: 'A clutch that does not fully disengage makes shifting hard and causes drag — check the linkage, hydraulics and release bearing first.' },
      { id: 'a3-q10', question: 'A differential whines and the noise follows vehicle speed, not engine speed. What is the most likely cause?', options: ['Worn wheel bearings', 'Worn or incorrectly set ring-and-pinion gears', 'A faulty transmission input bearing', 'Exhaust resonance'], answer: 1, explanation: 'Noise that follows road speed points to the final drive — ring-and-pinion wear or incorrect backlash/pinion depth.' },
    ],
  },
  {
    id: 'a4-quiz',
    title: 'A4 Suspension & Steering Practice Quiz',
    questions: [
      { id: 'a4-q1', question: 'The outer edges of both front tyres are wearing rapidly. What alignment angle is the most likely cause?', options: ['Excessive toe-in', 'Excessive negative camber', 'Insufficient caster', 'Excessive SAI'], answer: 0, explanation: 'Toe-in scrubs the tyres sideways as they roll — outer-edge wear on both fronts is a classic toe fault.' },
      { id: 'a4-q2', question: 'A vehicle pulls to the right and the steering wheel does not return to centre after a turn. What is the most likely cause?', options: ['Low tyre pressure on the left', 'Insufficient positive caster', 'Excessive toe-out', 'A worn stabiliser bar link'], answer: 1, explanation: 'Caster provides return-to-centre and straight-line stability. Too little positive caster makes the steering feel loose and wander.' },
      { id: 'a4-q3', question: 'A clunk is heard over bumps and the wheel has play at 3 and 9 o’clock. What should be checked first?', options: ['The shock absorbers', 'Tie-rod ends and the steering rack', 'The coil springs', 'The wheel bearings'], answer: 1, explanation: 'Play at 3 and 9 o’clock points to steering components — tie-rod ends or rack wear — rather than suspension or bearings.' },
      { id: 'a4-q4', question: 'After hitting a pothole, the steering wheel is off-centre but the vehicle tracks straight. What is the most likely cause?', options: ['A bent tie rod changing toe on one side', 'A worn ball joint', 'Low power-steering fluid', 'A faulty steering-angle sensor'], answer: 0, explanation: 'A bent tie rod changes toe on one side; the driver holds the wheel off-centre to keep the vehicle straight.' },
      { id: 'a4-q5', question: 'A vehicle bounces three times after a bounce test. What does this indicate?', options: ['Worn shock absorbers or struts', 'Broken coil springs', 'Low tyre pressure', 'A faulty stabiliser bar'], answer: 0, explanation: 'Good dampers settle the vehicle in one to two bounces. Continued bouncing means the shocks or struts are worn.' },
      { id: 'a4-q6', question: 'A power-steering pump whines, worse at full lock. Fluid is low and foamy. What is the most likely cause?', options: ['A faulty steering rack', 'Air in the system from a low-fluid leak', 'A worn drive belt only', 'A faulty EPS module'], answer: 1, explanation: 'Low fluid lets air into the pump, which cavitates and whines. Find and fix the leak, then bleed the system.' },
      { id: 'a4-q7', question: 'The rear tyres are wearing in a feathered pattern and the vehicle dog-tracks. What is the most likely cause?', options: ['Incorrect rear toe or thrust angle', 'Worn front ball joints', 'Incorrect front caster', 'A faulty ABS sensor'], answer: 0, explanation: 'Dog-tracking and rear tyre wear point to the rear axle — incorrect rear toe or a thrust-angle fault.' },
      { id: 'a4-q8', question: 'A strut is being replaced. What must be done afterwards?', options: ['Nothing — struts are self-aligning', 'A wheel alignment, because the strut is part of the steering geometry', 'A brake bleed', 'A transmission service'], answer: 1, explanation: 'A strut carries suspension load and sets camber and caster, so any strut replacement requires an alignment.' },
      { id: 'a4-q9', question: 'A vibration is felt through the steering wheel at 60 mph but not at 30 mph. What is the most likely cause?', options: ['A bent rim', 'An out-of-balance front wheel', 'A worn tie-rod end', 'A faulty wheel bearing'], answer: 1, explanation: 'A speed-related vibration felt in the steering wheel usually means a front wheel is out of balance.' },
      { id: 'a4-q10', question: 'An EPS warning light is on and steering is heavy. What is the correct first step?', options: ['Replace the EPS rack', 'Scan for DTCs and check power and ground at the EPS module', 'Top up the power-steering fluid', 'Replace the steering-angle sensor'], answer: 1, explanation: 'EPS diagnosis starts with DTCs and basic electrical checks — power, ground and sensor data — before any parts are replaced.' },
    ],
  },
  {
    id: 'a7-quiz',
    title: 'A7 Heating & Air Conditioning Practice Quiz',
    questions: [
      { id: 'a7-q1', question: 'Manifold gauges show low pressure on both the high and low sides. What is the most likely cause?', options: ['A blocked orifice tube', 'A low refrigerant charge', 'A faulty compressor clutch', 'A stuck expansion valve'], answer: 1, explanation: 'Low pressure on both sides means there is not enough refrigerant in the system — check for leaks before recharging.' },
      { id: 'a7-q2', question: 'The A/C blows warm and the compressor clutch does not engage. What is checked first?', options: ['Refrigerant pressure and the clutch circuit', 'The evaporator temperature sensor only', 'The blower motor resistor', 'The heater core'], answer: 0, explanation: 'A low-pressure switch will cut the compressor out on a low charge. Check pressures, fuses, the relay and the clutch circuit first.' },
      { id: 'a7-q3', question: 'The evaporator ices up and airflow drops. What is the most likely cause?', options: ['An overcharged system', 'Restricted airflow or a low refrigerant charge', 'A faulty condenser fan', 'A stuck blend door'], answer: 1, explanation: 'Low airflow or low charge lets the evaporator get too cold and freeze, blocking airflow.' },
      { id: 'a7-q4', question: 'The driver’s side blows cold but the passenger side blows warm. What is the most likely cause?', options: ['A low refrigerant charge', 'A faulty passenger blend-door actuator', 'A blocked condenser', 'A weak compressor'], answer: 1, explanation: 'One-sided temperature points to the blend door for that side — a failed actuator that is not moving the door.' },
      { id: 'a7-q5', question: 'After replacing a blend-door actuator, what must be done?', options: ['Nothing — it self-calibrates instantly', 'Perform the actuator calibration/relearn procedure', 'Recharge the A/C system', 'Replace the blower motor'], answer: 1, explanation: 'The climate-control module must learn the new actuator’s end positions, or the door will not move to the correct positions.' },
      { id: 'a7-q6', question: 'Only the highest blower speed works. What is the most likely cause?', options: ['A faulty blower motor', 'A failed blower motor resistor', 'A stuck blend door', 'A low refrigerant charge'], answer: 1, explanation: 'The resistor provides the lower speeds; when it fails, only the direct high-speed circuit works.' },
      { id: 'a7-q7', question: 'A technician is about to service a vehicle A/C system. What does EPA Section 609 require?', options: ['Nothing for R-1234yf systems', 'Certification, refrigerant recovery instead of venting, and approved equipment', 'A vacuum pump only', 'A new receiver-drier every time'], answer: 1, explanation: 'Section 609 requires technicians to be certified and to recover refrigerant with approved equipment — venting is prohibited.' },
      { id: 'a7-q8', question: 'The heater blows lukewarm at idle but hot at highway speed. What is the most likely cause?', options: ['A faulty blend door', 'Low coolant level or a stuck-open thermostat', 'A blocked A/C condenser', 'A failed blower motor'], answer: 1, explanation: 'Low coolant or a thermostat stuck open keeps coolant temperature low; at higher rpm the flow increases and heat improves.' },
      { id: 'a7-q9', question: 'An electronic leak detector alarms at a hose crimp. What is the correct repair?', options: ['Tighten the fitting', 'Replace the hose assembly and the affected O-rings, then evacuate and recharge', 'Add leak-stop sealant only', 'Ignore it if cooling is adequate'], answer: 1, explanation: 'A leaking hose must be replaced — sealants do not fix a crimp leak — and the system must be evacuated and recharged.' },
      { id: 'a7-q10', question: 'What is a safety precaution specific to R-1234yf?', options: ['It can be mixed freely with R-134a', 'It is mildly flammable — keep it away from ignition sources and use only approved fittings and equipment', 'It requires no certification to handle', 'It can be vented to the atmosphere in small amounts'], answer: 1, explanation: 'R-1234yf is mildly flammable and must not be mixed with R-134a. Use only approved equipment and fittings and keep it away from ignition sources.' },
    ],
  },
];

/* ------------------------------------------------------------------ */
/* Mock exams — 3 timed exams, 10 questions each, 85% pass mark.      */
/* ------------------------------------------------------------------ */

export const MOCK_EXAMS: MockExam[] = [
  {
    id: 'mock-1',
    title: 'Mock Exam 1 — Engine & Drivetrain',
    areas: 'A1 · A2 · A3',
    minutes: 20,
    passMark: 85,
    questions: [
      { id: 'm1-q1', question: 'A leak-down test shows air escaping from the oil filler cap. What is leaking?', options: ['An intake valve', 'Piston rings', 'The head gasket into a water jacket', 'An exhaust valve'], answer: 1, explanation: 'Air reaching the crankcase during a leak-down test means the rings are not sealing.' },
      { id: 'm1-q2', question: 'A timing belt is due for replacement. What else is normally replaced at the same time?', options: ['The water pump and tensioner, if driven by the belt', 'The oxygen sensors', 'The fuel injectors', 'The starter motor'], answer: 0, explanation: 'A belt-driven water pump and tensioner are accessible during the job and are common failure points — replacing them prevents a repeat teardown.' },
      { id: 'm1-q3', question: 'An automatic transmission has no reverse but all forward gears work. What is the most likely cause?', options: ['A failed torque converter', 'A failed reverse clutch or band', 'Low engine oil', 'A faulty speed sensor'], answer: 1, explanation: 'Loss of one gear range with the others working points to the clutch or band for that range.' },
      { id: 'm1-q4', question: 'A torque converter clutch shudders at cruising speed. What is the most likely cause?', options: ['Worn engine mounts', 'Contaminated or degraded transmission fluid, or a faulty lock-up clutch', 'A faulty throttle position sensor', 'Low coolant'], answer: 1, explanation: 'Lock-up shudder is usually fluid or clutch related — check fluid condition and the lock-up control circuit first.' },
      { id: 'm1-q5', question: 'A manual transmission grinds going into reverse only. What is the most likely cause?', options: ['Reverse has no synchronizer — the clutch is not fully disengaging', 'Low differential oil', 'A worn release bearing', 'A bent driveshaft'], answer: 0, explanation: 'Reverse is usually unsynchronised, so any clutch drag shows up as a grind in reverse first.' },
      { id: 'm1-q6', question: 'A vehicle vibrates under acceleration but not when coasting. What is the most likely cause?', options: ['A wheel balance fault', 'A worn inner CV joint or driveshaft angle fault', 'A faulty brake rotor', 'Low tyre pressure'], answer: 1, explanation: 'Vibration that appears only under load points to the drivetrain — a worn inner CV joint or a driveshaft angle problem.' },
      { id: 'm1-q7', question: 'A differential is noisy on turns but quiet in a straight line. What is the most likely cause?', options: ['Worn ring-and-pinion gears', 'Worn spider/side gears in the differential', 'A faulty wheel bearing', 'Low transmission fluid'], answer: 1, explanation: 'The spider gears only work when the wheels turn at different speeds — in a turn — so noise there points to them.' },
      { id: 'm1-q8', question: 'A clutch disc is replaced but the pedal feels spongy and the clutch drags. What is the most likely cause?', options: ['The wrong disc was fitted', 'Air in the hydraulic clutch system', 'A worn flywheel', 'A faulty pilot bearing'], answer: 1, explanation: 'Air in the hydraulics prevents full clutch release. Bleed the system and check for leaks.' },
      { id: 'm1-q9', question: 'An engine has low oil pressure at idle but normal pressure at higher rpm. What is the most likely cause?', options: ['A faulty oil pressure sensor only', 'Worn main bearings increasing oil clearance', 'A clogged oil filter only', 'The wrong oil grade only'], answer: 1, explanation: 'Worn bearings leak oil pressure most at idle, when pump output is lowest. Verify with a mechanical gauge before condemning the engine.' },
      { id: 'm1-q10', question: 'A cylinder head is removed and the head gasket shows a burn path between two adjacent cylinders. What will the symptoms be?', options: ['Oil in the coolant only', 'Low compression on both adjacent cylinders and a rough idle', 'A coolant leak to the outside only', 'High oil pressure'], answer: 1, explanation: 'A gasket failure between cylinders lets compression leak from one cylinder to the next, dropping compression on both.' },
    ],
  },
  {
    id: 'mock-2',
    title: 'Mock Exam 2 — Chassis, Steering & Brakes',
    areas: 'A4 · A5',
    minutes: 20,
    passMark: 85,
    questions: [
      { id: 'm2-q1', question: 'A vehicle pulls left under braking only. What is the most likely cause?', options: ['Incorrect front toe', 'A sticking right-front caliper or a restricted right-front brake hose', 'Worn rear shocks', 'Low tyre pressure on the left'], answer: 1, explanation: 'A pull that appears only under braking means one side is braking harder — a sticking caliper or a hose acting as a one-way valve on the opposite side.' },
      { id: 'm2-q2', question: 'Brake pedal travel increases gradually over weeks, with no visible leak. What is the most likely cause?', options: ['Air in the system', 'Worn brake pads increasing caliper piston travel', 'A faulty brake booster', 'A stuck caliper'], answer: 1, explanation: 'As pads wear, caliper pistons extend further and the pedal sits lower. Check pad thickness and fluid level before suspecting the master cylinder.' },
      { id: 'm2-q3', question: 'A brake rotor has 0.004 in. of lateral runout. The specification is 0.002 in. What will the driver feel?', options: ['A soft pedal', 'A pedal pulsation when braking', 'A pull to one side', 'A grinding noise at low speed'], answer: 1, explanation: 'Excessive runout makes the pads move in and out as the rotor turns, felt as a pulsation through the pedal.' },
      { id: 'm2-q4', question: 'An ABS light is on and the scan tool shows a rear wheel-speed sensor reading 0 mph while driving. What is the most likely cause?', options: ['A faulty ABS module', 'A damaged tone ring or a failed sensor', 'Low brake fluid', 'Worn brake pads'], answer: 1, explanation: 'A sensor reading zero while the wheel turns means the sensor or its tone ring is not producing a signal.' },
      { id: 'm2-q5', question: 'A vehicle has excessive body roll in corners and a clunk from the front. What is the most likely cause?', options: ['Worn shock absorbers', 'A broken stabiliser-bar link', 'Low tyre pressure', 'A faulty steering rack'], answer: 1, explanation: 'A broken sway-bar link removes roll resistance on one side and clunks as the bar moves.' },
      { id: 'm2-q6', question: 'The steering wheel vibrates at highway speed and the front tyres show cupping. What is the most likely cause?', options: ['Incorrect toe', 'Worn shock absorbers or struts', 'A bent tie rod', 'Low power-steering fluid'], answer: 1, explanation: 'Cupped tyre wear and vibration point to worn dampers letting the wheel bounce instead of staying planted.' },
      { id: 'm2-q7', question: 'A power-steering rack leaks from the inner tie-rod boots. What is the correct repair?', options: ['Top up the fluid', 'Replace or rebuild the rack — the internal seals have failed', 'Replace the tie-rod ends only', 'Flush the system'], answer: 1, explanation: 'Fluid in the boots means the rack’s internal seals are leaking. Topping up only delays the repair.' },
      { id: 'm2-q8', question: 'A vehicle’s steering feels heavy at low speed but normal at highway speed. What is the most likely cause?', options: ['Incorrect caster', 'A failing power-steering pump or low system pressure', 'Worn ball joints', 'Incorrect toe'], answer: 1, explanation: 'Power assist matters most at parking speeds. A weak pump or low pressure shows up there first.' },
      { id: 'm2-q9', question: 'After a wheel alignment, the steering wheel is centred but the vehicle drifts right on a flat road. What is the most likely cause?', options: ['The alignment was done wrong', 'A radial tyre pull or a dragging right brake', 'Incorrect SAI', 'A faulty steering-angle sensor'], answer: 1, explanation: 'If the alignment is correct, a drift is usually a tyre pull (swap tyres side to side to confirm) or a dragging brake.' },
      { id: 'm2-q10', question: 'A MacPherson strut top mount is worn. What symptom will it cause?', options: ['A clunk over bumps and a grinding noise when steering', 'A soft brake pedal', 'Engine vibration at idle', 'Poor fuel economy'], answer: 0, explanation: 'The top mount carries the strut bearing — when it wears, the strut clunks over bumps and grinds as it turns with the steering.' },
    ],
  },
  {
    id: 'mock-3',
    title: 'Mock Exam 3 — Electrical, HVAC & Engine Performance',
    areas: 'A6 · A7 · A8',
    minutes: 20,
    passMark: 85,
    questions: [
      { id: 'm3-q1', question: 'A battery tests good but the engine cranks slowly. Voltage at the starter is 9 V during cranking. What is the most likely cause?', options: ['A faulty starter motor', 'Excessive voltage drop in the starter circuit', 'A faulty alternator', 'A bad ignition switch only'], answer: 1, explanation: 'Low voltage at the starter during cranking with a good battery means resistance in the cables or connections — measure the drop across each part of the circuit.' },
      { id: 'm3-q2', question: 'An alternator charges at 12.1 V with the engine running. What is the most likely cause?', options: ['A fully charged battery', 'A faulty alternator or regulator, or a slipping drive belt', 'A faulty starter', 'A bad ground at the battery only'], answer: 1, explanation: 'Charging voltage should be roughly 13.5–14.8 V. 12.1 V means the alternator is not producing — check the belt, connections and regulator.' },
      { id: 'm3-q3', question: 'Multiple modules report communication faults at the same time. What is the most likely cause?', options: ['A faulty scan tool', 'A CAN bus fault — short, open or missing termination', 'A weak battery only', 'A faulty sensor'], answer: 1, explanation: 'Several modules failing to communicate together points to the shared bus, not to each module individually.' },
      { id: 'm3-q4', question: 'A vehicle’s A/C high-side pressure is very high and the low side is normal. What is the most likely cause?', options: ['A low refrigerant charge', 'Restricted airflow through the condenser or an overcharge', 'A faulty evaporator', 'A stuck blend door'], answer: 1, explanation: 'High head pressure with a normal low side means the condenser cannot shed heat — check the fan, airflow and for overcharge.' },
      { id: 'm3-q5', question: 'The heater core hoses are both cold with the engine at operating temperature. What is the most likely cause?', options: ['A faulty blend door', 'A stuck-closed thermostat or a blocked heater core', 'A failed blower motor', 'Low refrigerant'], answer: 1, explanation: 'Cold heater hoses mean hot coolant is not reaching the core — a thermostat stuck open, low coolant or a blocked core.' },
      { id: 'm3-q6', question: 'An engine has a P0300 random misfire code. Fuel trims are normal and compression is good. What is the most likely cause?', options: ['A vacuum leak', 'An ignition fault — coil, plug or secondary wiring', 'A faulty fuel pump', 'A clogged catalytic converter'], answer: 1, explanation: 'Random misfire with normal fuel trims and good compression points to ignition — check plugs, coils and secondary wiring.' },
      { id: 'm3-q7', question: 'An oxygen sensor waveform is flat at 0.9 V. What does this indicate?', options: ['A lean condition', 'A rich condition or a faulty sensor stuck high', 'A normal sensor', 'A vacuum leak'], answer: 1, explanation: 'A healthy O2 sensor switches rapidly between about 0.1 V and 0.9 V. A flat high reading means a rich mixture or a stuck sensor.' },
      { id: 'm3-q8', question: 'A vehicle fails an emissions test for high NOx. What is the most likely cause?', options: ['A faulty catalytic converter or an EGR fault causing high combustion temperatures', 'A rich fuel mixture', 'A faulty oxygen sensor reading lean', 'A clogged air filter'], answer: 0, explanation: 'NOx forms at high combustion temperatures — a failed EGR system or a catalyst that can no longer reduce NOx is the usual cause.' },
      { id: 'm3-q9', question: 'A scan tool shows a throttle position sensor reading that does not change with pedal movement. What is the most likely cause?', options: ['A faulty PCM', 'A faulty TPS or its wiring', 'A vacuum leak', 'A faulty MAF sensor'], answer: 1, explanation: 'A TPS that does not respond to the pedal is either a failed sensor or a broken reference, signal or ground wire.' },
      { id: 'm3-q10', question: 'A CAN bus waveform shows both lines stuck at the same voltage. What is the most likely cause?', options: ['A missing terminating resistor', 'A short between CAN-H and CAN-L', 'A faulty module only', 'A low battery'], answer: 1, explanation: 'CAN-H and CAN-L at the same voltage means they are shorted together — the differential signal collapses and modules stop communicating.' },
    ],
  },
];

/* ------------------------------------------------------------------ */
/* Modules — 22 lessons.                                              */
/* ------------------------------------------------------------------ */

const A1_VIDEO_SECTIONS: StudySection[] = [
  { heading: 'The block itself', body: 'The engine block is the foundation of the engine: a rigid casting that holds the cylinders, the crankshaft, the camshaft on some designs, and the passages for coolant and oil. Everything else bolts to it, so its dimensions decide the engine’s geometry — bore centre spacing, deck height and crankshaft centreline.' },
  { heading: 'Bores and water jackets', body: 'Each cylinder bore is a precision-machined surface the piston rings seal against. Around the bores are water jackets — passages that carry coolant to pull heat away from the combustion chamber. Bore wear is measured with a dial bore gauge for taper and out-of-round; beyond specification, the block is rebored and fitted with oversize pistons.' },
  { heading: 'Crankshaft, main caps and bearings', body: 'The crankshaft turns the pistons’ up-and-down motion into rotation. It runs in main bearings held by main caps bolted to the block. Bearing clearance is checked with Plastigage or a micrometer, and crankshaft end play — controlled by thrust bearings — is measured with a dial indicator.' },
  { heading: 'Deck, head and gasket', body: 'The deck is the flat top surface the cylinder head seals against with the head gasket. The deck must be flat within specification: a straightedge and feeler gauge reveal warpage that would let combustion pressure or coolant escape. The head carries the valvetrain, and the gasket seals combustion pressure, oil and coolant between the two.' },
];

const A6_AUDIO_SECTIONS: StudySection[] = [
  { heading: 'One fault, many symptoms', body: 'Modern vehicles are networks: engine, transmission, brakes, body and infotainment modules share information over CAN bus. A single network fault can set codes in several modules at once, so a list of unrelated codes usually points to the network itself, not to each module.' },
  { heading: 'The 60-ohm test', body: 'A healthy CAN bus measures about 60 ohms between CAN-H and CAN-L at the diagnostic connector — two 120-ohm terminating resistors in parallel. Around 120 ohms means one resistor is missing; near zero means a short between the lines.' },
  { heading: 'Finding the bad module', body: 'When the bus is down, modules are disconnected one at a time while watching bus resistance or waveform. When the fault clears, the last module removed is the suspect — then its power, ground and wiring are tested before it is replaced.' },
  { heading: 'The sensor-actuator loop', body: 'Sensors report conditions to a control module, the module decides, and actuators carry out the command. A fault anywhere in the loop — a biased sensor, a bad ground, a stuck actuator — changes the outcome, so diagnosis follows the signal from sensor to module to actuator.' },
];

const SLIDE_DECK_TITLES: string[] = [
  'ASE A-Series Certification & Automotive Diagnostics Mastery',
  'The Master Diagnostician’s Mindset',
  'Mechanical Core: Force & Synchronization',
  'Power Delivery Synthesis: Transmission Architectures',
  'Physics of Stopping: Hydraulic Multiplication',
  'Nervous System: Electrical Foundations',
  'Decoding the Vehicle’s Voice: OBD-II & DTCs (P0171)',
  'Sensor-Actuator Loop',
  'Circuit Fault Diagnostics Matrix',
  'Tool Integration: Diagnostic Triad',
  'Network Diagnostics: CAN Bus Topology',
  'Synthesis: Cross-System Fault Cascade',
  'Iterative Troubleshooting Loop',
  'Defensible Documentation & Reporting',
  'ASE Exam Attack Strategy (6-week timeline)',
];

export const PORTAL_MODULES: PortalModule[] = [
  {
    id: 'a1',
    code: 'A1',
    title: 'Engine Repair',
    summary: 'Engine mechanical diagnosis: block anatomy, compression and leak-down testing, valvetrain and cylinder-head service.',
    lessons: [
      { id: 'a1-video', kind: 'video', title: 'Anatomy of the Engine Block', duration: '8:20 video', description: 'Video Overview from the notebook — a walkthrough of the engine block: bores, water jackets, crankshaft, main caps and deck.', mediaLabel: 'Video Overview · 8:20', mediaType: 'video', sections: A1_VIDEO_SECTIONS },
      { id: 'a1-guide', kind: 'guide', title: 'A1 Engine Repair Study Notes', duration: 'Study notes', description: 'Core A1 material from the ASE A-Series Study Guide, including the course mind map: key components, OBD-II systems, sensor categories and ASE exam topics.', sections: [
        { heading: 'Compression and leak-down testing', body: 'A compression test measures how well each cylinder seals; a leak-down test pressurises the cylinder and shows where air escapes — intake, exhaust, crankcase or cooling system. Together they separate ring wear from valve and gasket faults.' },
        { heading: 'Valvetrain and timing', body: 'Camshaft timing decides when valves open relative to piston position. A timing chain one tooth off causes misfires, low power and, on interference engines, valve-to-piston contact. Always verify timing marks after chain or belt work.' },
        { heading: 'Cylinder-head service', body: 'Check the head deck for warpage with a straightedge and feeler gauge, inspect valves and seats for burning and pitting, and measure valve-guide clearance. A head gasket failure between two cylinders drops compression on both.' },
        { heading: 'Course mind map — A1 topics', body: 'The notebook mind map branches from "Automotive Diagnostic and Repair Mastery" into Key Components (block, crankshaft, valvetrain), OBD-II Systems (DTCs, fuel trim, misfire monitors), Sensor Categories (position, pressure, temperature, oxygen) and ASE A-Series Exam Topics (A1, A2, A5, A6, A8 covered in the source material).' },
      ] },
      { id: 'a1-infographic', kind: 'infographic', title: 'Automotive Diagnostic & Fault Resolution Blueprint', duration: 'Infographic', description: 'Bento-grid overview of core system diagnostics and cross-system fault resolution — the engine blueprint and the diagnostic flow, side by side.', bullets: ['Head & valvetrain', 'Deck & gasket', 'Bores', 'Water jackets', 'Crankshaft', 'Main caps', 'Oil pan'], sections: [
        { heading: 'How to read the blueprint', body: 'Start at the symptom, then follow the system: mechanical (compression, timing), fuel and air (trim, injectors), ignition (coil, plug, secondary wiring), and network (CAN bus, module communication). Cross-system faults — a misfire that is really a network fault — are the ones that cost the most diagnostic time.' },
      ] },
      { id: 'a1-flashcards', kind: 'flashcards', title: 'A1 Flashcards', duration: '6 cards', description: 'Spaced-repetition flashcards from the original notebook deck: bore measurement, compression testing, valvetrain and bearings.', flashcardDeckId: 'a1-deck' },
    ],
  },
  {
    id: 'a2',
    code: 'A2',
    title: 'Automatic Transmission / Transaxle',
    summary: 'Hydraulic pressure testing, torque converter lock-up, shift solenoids and transaxle diagnostics.',
    lessons: [
      { id: 'a2-guide', kind: 'guide', title: 'A2 Automatic Transmission Study Notes', duration: 'Study notes', description: 'Automatic transmission and transaxle diagnostics from the ASE A-Series Study Guide.', sections: [
        { heading: 'Fluid first', body: 'Level and condition come before any electronic test. Low or burnt fluid causes delayed engagement, slipping and overheating — and it is the cheapest thing to check.' },
        { heading: 'Hydraulic pressure testing', body: 'A line-pressure test checks whether the pump, pressure regulator and valve body can build the pressure each gear range needs. Low pressure in one range points to the clutch or circuit for that range.' },
        { heading: 'Torque converter and lock-up', body: 'The torque converter multiplies torque at low speed and locks up at cruise for economy. Lock-up shudder is usually fluid or clutch related; a stall test separates converter faults from engine faults.' },
        { heading: 'Shift solenoids and codes', body: 'A solenoid code such as P0750 flags the circuit, not the part. Test solenoid resistance, power and ground before replacing the solenoid or the control module.' },
      ] },
      { id: 'a2-flashcards', kind: 'flashcards', title: 'A2 Flashcards', duration: '6 cards', description: 'Spaced-repetition flashcards: torque converter, line pressure, stall testing and shift solenoids.', flashcardDeckId: 'a2-deck' },
    ],
  },
  {
    id: 'a3',
    code: 'A3',
    title: 'Manual Drive Train & Axles',
    summary: 'Clutch, manual transmissions, driveshafts, U-joints, CV joints, differentials and 4WD.',
    reviewPending: true,
    lessons: [
      { id: 'a3-guide', kind: 'guide', title: 'ASE A3, A4 & A7 Study Guide — A3 section', duration: 'Study guide', description: 'Manual drive train and axles: clutch, manual transmissions/transaxles, driveshafts and U-joints/CV joints, differential and rear axle service, 4WD/AWD.', reviewPending: true, sections: [
        { heading: 'Clutch', body: 'The clutch couples and uncouples the engine from the transmission. Slipping comes from worn lining, a weak pressure plate or oil contamination; chatter from a glazed or warped flywheel; drag from a clutch that does not fully release.' },
        { heading: 'Manual transmissions and transaxles', body: 'Synchronizers match gear speeds before engagement — worn blocker rings cause clash in one gear. A transmission that pops out of gear has worn hubs, a bent shift fork or weak detents. Reverse is usually unsynchronised, so clutch drag shows up there first.' },
        { heading: 'Driveshafts, U-joints and CV joints', body: 'Driveshaft yokes must be in phase or the shaft vibrates at speed. Worn U-joints clunk on torque reversal; worn outer CV joints click on turns after the boot tears and loses grease.' },
        { heading: 'Differential and rear axle', body: 'Ring-and-pinion backlash and contact pattern decide noise and life: too little causes overheating, too much causes clunking. A limited-slip differential sends torque to the wheel with grip.' },
        { heading: '4WD and AWD', body: 'Part-time 4WD locks the axles together, so it binds on dry pavement in turns. The transfer case splits torque front to rear and provides low range.' },
      ] },
      { id: 'a3-flashcards', kind: 'flashcards', title: 'A3 Flashcards', duration: '20 cards', description: 'Flashcards for manual drive train and axles: clutch, synchronizers, driveshafts, differentials and 4WD.', reviewPending: true, flashcardDeckId: 'a3-deck' },
      { id: 'a3-quiz', kind: 'quiz', title: 'A3 Practice Quiz', duration: '10 questions', description: 'Practice quiz for A3 Manual Drive Train & Axles — 10 questions.', reviewPending: true, quizId: 'a3-quiz' },
    ],
  },
  {
    id: 'a4',
    code: 'A4',
    title: 'Suspension & Steering',
    summary: 'Steering architecture, suspension systems, wheel alignment and wheels/tyres.',
    reviewPending: true,
    lessons: [
      { id: 'a4-guide', kind: 'guide', title: 'ASE A3, A4 & A7 Study Guide — A4 section', duration: 'Study guide', description: 'Suspension and steering: steering architecture, suspension systems, wheel alignment — camber, caster, toe, SAI and scrub radius — wheels and tyres.', reviewPending: true, sections: [
        { heading: 'Steering architecture', body: 'Rack-and-pinion steering turns the driver’s input into wheel angle through tie rods. Play at 3 and 9 o’clock points to tie-rod ends or rack wear; a bent tie rod changes toe on one side and leaves the wheel off-centre.' },
        { heading: 'Suspension systems', body: 'Springs carry the load, dampers control oscillation. A bounce test that settles in more than two bounces means worn shocks or struts. A strut also carries suspension load and sets alignment angles, so it must be aligned after replacement.' },
        { heading: 'Wheel alignment', body: 'Camber tilts the wheel, caster stabilises steering and returns it to centre, toe sets the direction the tyres point. SAI and scrub radius work with caster to centre the steering and manage road forces. Thrust angle is whether the rear axle points straight ahead.' },
        { heading: 'Wheels and tyres', body: 'Tyre wear patterns diagnose alignment: outer-edge wear from toe-in, inner-edge wear from toe-out, cupping from worn dampers. Wheels are torqued in a star pattern, in stages, to the manufacturer’s specification.' },
      ] },
      { id: 'a4-flashcards', kind: 'flashcards', title: 'A4 Flashcards', duration: '20 cards', description: 'Flashcards for suspension and steering: alignment angles, ball joints, struts, EPS and wheel balance.', reviewPending: true, flashcardDeckId: 'a4-deck' },
      { id: 'a4-quiz', kind: 'quiz', title: 'A4 Practice Quiz', duration: '10 questions', description: 'Practice quiz for A4 Suspension & Steering — 10 questions.', reviewPending: true, quizId: 'a4-quiz' },
    ],
  },
  {
    id: 'a5',
    code: 'A5',
    title: 'Brakes',
    summary: 'Hydraulic and ABS brakes: inspection, service, proportioning and electronic stability control.',
    lessons: [
      { id: 'a5-guide', kind: 'guide', title: 'A5 Brakes Study Notes', duration: 'Study notes', description: 'Brake system inspection and service from the ASE A-Series Study Guide, including a 6-card flashcard set inside this lesson.', sections: [
        { heading: 'Hydraulic brakes', body: 'Brake fluid transmits pressure, lubricates seals and resists boiling. Air in the system makes the pedal spongy; a low pedal that sinks can mean a master-cylinder fault. Fluid is hygroscopic, so moisture lowers its boiling point.' },
        { heading: 'Rotors, pads and calipers', body: 'Check rotor thickness against minimum spec, lateral runout with a dial indicator, and pad wear. A stuck slide pin causes uneven wear and a pull; excessive runout causes pedal pulsation.' },
        { heading: 'ABS and stability control', body: 'ABS modulates pressure to prevent wheel lock-up so the driver can still steer. Wheel-speed sensors and tone rings are the usual fault points — check air gap, wiring and ring condition before replacing the module.' },
      ], flashcardDeckId: 'a5-deck' },
    ],
  },
  {
    id: 'a6',
    code: 'A6',
    title: 'Electrical / Electronic Systems',
    summary: 'Electrical foundations, voltage-drop testing, CAN-bus network diagnostics and the sensor-actuator loop.',
    lessons: [
      { id: 'a6-audio', kind: 'audio', title: 'Diagnosing Interconnected Vehicle Network Faults', duration: '21:03 audio', description: 'Audio Overview from the notebook — a deep dive into network faults: how one CAN-bus fault can set codes in many modules at once.', mediaLabel: 'Audio Overview · 21:03', mediaType: 'audio', sections: A6_AUDIO_SECTIONS },
      { id: 'a6-guide', kind: 'guide', title: 'A6 Electrical Study Notes', duration: 'Study notes', description: 'Electrical and electronic systems analysis from the ASE A-Series Study Guide.', sections: [
        { heading: 'Voltage-drop testing', body: 'A voltage-drop test finds unwanted resistance in a live circuit. More than about 0.5 V across a high-current cable means a corroded connection or damaged wire — even when the circuit looks fine at rest.' },
        { heading: 'Charging and starting', body: 'Test the battery first, then charging voltage under load (typically 13.5–14.8 V) and starter voltage during cranking. Low voltage at the starter with a good battery means resistance in the circuit.' },
        { heading: 'CAN bus and modules', body: 'Modules share data over CAN bus. A healthy bus reads about 60 ohms at the diagnostic connector. Multiple modules reporting communication faults together points to the bus, not to each module.' },
        { heading: 'DTCs are a starting point', body: 'A code names the circuit or system the module flagged, not the part that failed. Diagnosis still requires testing the circuit — sensor, wiring, module and actuator — before replacing anything.' },
      ] },
      { id: 'a6-flashcards', kind: 'flashcards', title: 'A6 Flashcards', duration: '6 cards', description: 'Spaced-repetition flashcards: voltage drop, parasitic draw, CAN bus, DTCs and charging.', flashcardDeckId: 'a6-deck' },
    ],
  },
  {
    id: 'a7',
    code: 'A7',
    title: 'Heating & Air Conditioning',
    summary: 'Refrigeration cycle, manifold gauge analysis, heating systems, electronic climate control and EPA Section 609.',
    reviewPending: true,
    lessons: [
      { id: 'a7-guide', kind: 'guide', title: 'ASE A3, A4 & A7 Study Guide — A7 section', duration: 'Study guide', description: 'Heating and air conditioning: refrigeration cycle, manifold pressure gauge analysis, heating systems, electronic climate control and EPA Section 609.', reviewPending: true, sections: [
        { heading: 'The refrigeration cycle', body: 'Compression, condensation, expansion and evaporation. The compressor raises refrigerant pressure; the condenser releases heat outside; the expansion device drops pressure so the refrigerant boils cold in the evaporator and absorbs cabin heat.' },
        { heading: 'Manifold gauge analysis', body: 'High- and low-side pressures together diagnose the system: low on both sides means low charge, high head pressure means the condenser cannot shed heat, and a frozen evaporator means restricted airflow or low charge.' },
        { heading: 'Heating systems', body: 'The heater core uses hot engine coolant to warm cabin air. Weak heat at idle that improves at speed points to low coolant or a thermostat stuck open; cold heater hoses mean coolant is not reaching the core.' },
        { heading: 'Electronic climate control and EPA Section 609', body: 'Automatic systems use cabin, ambient and sun-load sensors to hold a set temperature, moving blend doors and the blower themselves. Section 609 requires certification, refrigerant recovery instead of venting, and approved equipment. R-1234yf is mildly flammable and must not be mixed with R-134a.' },
      ] },
      { id: 'a7-flashcards', kind: 'flashcards', title: 'A7 Flashcards', duration: '20 cards', description: 'Flashcards for heating and air conditioning: refrigeration cycle, gauges, blend doors and EPA 609.', reviewPending: true, flashcardDeckId: 'a7-deck' },
      { id: 'a7-quiz', kind: 'quiz', title: 'A7 Practice Quiz', duration: '10 questions', description: 'Practice quiz for A7 Heating & Air Conditioning — 10 questions.', reviewPending: true, quizId: 'a7-quiz' },
    ],
  },
  {
    id: 'a8',
    code: 'A8',
    title: 'Engine Performance',
    summary: 'OBD-II fuel trim, ignition and emissions performance, plus the Diagnostic Workbench and the full slide deck.',
    lessons: [
      { id: 'a8-simulator', kind: 'simulator', title: 'ASE A-Series Diagnostic Workbench', duration: 'Interactive simulator', description: 'Interactive diagnostic simulator with 5 bays. Each bay gives a symptom and a DTC (where one exists) — pick the diagnosis and check your reasoning.', simulatorBays: [
        { id: 'bay-1', title: 'Bay 1 — Cylinder 1 misfire', areas: 'A1 · A5 · A8', dtc: 'P0301', symptom: 'Rough idle, flashing malfunction indicator lamp, noticeable shake at idle that smooths out at higher rpm.', options: ['Replace the fuel pump', 'Swap the cylinder 1 coil and plug with another cylinder, then test compression', 'Replace the catalytic converter', 'Flush the transmission'], answer: 1, diagnosis: 'P0301 is a cylinder 1 misfire. Move the coil and plug to another cylinder: if the misfire follows, the coil or plug is faulty. If it stays, test compression on cylinder 1.' },
        { id: 'bay-2', title: 'Bay 2 — System too lean', areas: 'A6 · A8', dtc: 'P0171', symptom: 'Long-term fuel trim +18% at idle, near 0% at cruise, rough idle, no other codes.', options: ['Replace the fuel pump', 'Replace the oxygen sensor', 'Smoke-test the intake for a vacuum leak after the MAF sensor', 'Replace the catalytic converter'], answer: 2, diagnosis: 'High trim at idle that clears at cruise means unmetered air entering after the MAF sensor — a vacuum leak. A smoke test finds it.' },
        { id: 'bay-3', title: 'Bay 3 — Shift solenoid fault', areas: 'A2', dtc: 'P0750', symptom: 'Transmission will not shift out of second gear, shift solenoid A code stored.', options: ['Replace the transmission', 'Test the shift solenoid circuit — resistance, power and ground', 'Change the transmission fluid and filter', 'Replace the torque converter'], answer: 1, diagnosis: 'P0750 flags the shift-solenoid circuit. Test the solenoid and its wiring first — the code names the circuit, not the part.' },
        { id: 'bay-4', title: 'Bay 4 — Harsh shift and ABS light', areas: 'A2 · A5', dtc: null, symptom: 'Harsh shifts and an ABS warning light appeared after recent brake work on the front wheels. No transmission codes stored.', options: ['Replace the transmission control module', 'Inspect the front wheel-speed sensors, tone rings and wiring disturbed during the brake work', 'Replace the brake master cylinder', 'Flush the brake fluid'], answer: 1, diagnosis: 'The transmission uses wheel-speed data for shift timing. A wheel-speed sensor or tone ring disturbed during brake work explains both the ABS light and the harsh shifts.' },
        { id: 'bay-5', title: 'Bay 5 — Modules offline', areas: 'A6', dtc: null, symptom: 'Several modules report communication faults at once; the scan tool connects intermittently.', options: ['Replace each module that set a code', 'Check CAN bus resistance (about 60 ohms) and the bus waveform, then isolate modules one at a time', 'Replace the battery', 'Clear the codes and road-test'], answer: 1, diagnosis: 'Multiple modules failing together points to the shared CAN bus. Check termination resistance and the waveform, then disconnect modules one at a time until communication returns.' },
      ] },
      { id: 'a8-slides', kind: 'slides', title: 'Complete Course Slide Deck — 15-Slide Review', duration: '15 slides', description: 'The finished slide deck from the notebook. The slide outline is below — the exported deck file has not been uploaded yet, so the slides play from the outline for now.', mediaLabel: 'Slide Deck · 15 slides · PDF not uploaded yet', mediaType: 'pdf', slideTitles: SLIDE_DECK_TITLES },
      { id: 'a8-quiz', kind: 'quiz', title: 'A-Series Practice Quiz', duration: '12 questions', description: 'The original 12-question practice quiz from the notebook: engine misfire, compression, transmission, brakes, electrical and CAN bus.', quizId: 'a-series-quiz' },
    ],
  },
];

export const ALL_LESSONS: PortalLesson[] = PORTAL_MODULES.flatMap((m) => m.lessons);
export const LESSON_COUNT = ALL_LESSONS.length; // 22
export const FLASHCARD_COUNT = ALL_FLASHCARDS.length; // 84
export const PRACTICE_QUESTION_COUNT = PRACTICE_QUIZZES.reduce((n, q) => n + q.questions.length, 0); // 42
export const MOCK_QUESTION_COUNT = MOCK_EXAMS.reduce((n, e) => n + e.questions.length, 0); // 30
export const TOTAL_QUESTION_COUNT = PRACTICE_QUESTION_COUNT + MOCK_QUESTION_COUNT; // 72

export function getFlashcardsForDeck(deckId: string): Flashcard[] {
  return ALL_FLASHCARDS.filter((c) => c.deckId === deckId);
}

export function getQuizById(quizId: string): PracticeQuiz | undefined {
  return PRACTICE_QUIZZES.find((q) => q.id === quizId);
}
