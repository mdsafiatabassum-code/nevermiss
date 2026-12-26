import type {
  ActivityItem,
  InterventionRecommendation,
  InvestigationRecord,
  NotificationItem,
  PipelineStageState,
} from '../types/domain';

export const WELCOME_HERO_IMAGE =
  '/src/assets/images/welcome_hero_intersection_1798217415588.jpg';
export const SAMPLE_CROSSWALK_IMAGE =
  '/src/assets/images/sample_crosswalk_frame_1798217415847.jpg';
export const SAMPLE_JUNCTION_IMAGE =
  '/src/assets/images/sample_junction_frame_1798217417761.jpg';

const buildDemoStages = (note: string): PipelineStageState[] => [
  { id: 'uploaded', label: 'Video uploaded', status: 'completed', detail: 'Sample clip loaded from DEMO DATA registry.' },
  { id: 'validated', label: 'Video validated', status: 'completed', detail: 'Container metadata and frame dimensions verified.' },
  { id: 'frames_extracted', label: 'Frames extracted', status: 'completed', detail: 'Illustrative key frames sampled for walkthrough.' },
  { id: 'users_detected', label: 'Road users detected', status: 'fallback', detail: 'DEMO DATA annotation (no live YOLO inference executed).' },
  { id: 'objects_tracked', label: 'Objects tracked', status: 'fallback', detail: 'Illustrative demo trajectories — install OpenCV + YOLO weights for live ID tracking.' },
  { id: 'interactions_evaluated', label: 'Potential dangerous interactions evaluated', status: 'completed', detail: note },
  { id: 'report_generated', label: 'Risk report generated', status: 'completed', detail: 'Stored as clearly labeled DEMO DATA record.' },
];

export const DEMO_INVESTIGATIONS: InvestigationRecord[] = [
  {
    id: 'NM-DEMO-101',
    filename: 'demo_indiranagar_crosswalk_dusk.mp4',
    fileSizeBytes: 18420000,
    durationSec: 46,
    resolution: '1920x1080',
    location: {
      label: '100 Feet Rd & 12th Main Crosswalk, Bengaluru (DEMO)',
      latitude: 12.9719,
      longitude: 77.6412,
      isUnspecified: false,
      roadContext: 'Signalized urban crosswalk with evening retail foot traffic',
    },
    investigationDate: '2026-12-22',
    createdAt: '2026-12-22T18:45:00Z',
    processingStatus: 'Completed',
    analysisMode: 'demo',
    isDemoData: true,
    detectedRoadUsersTotal: 14,
    detectedByType: [
      { type: 'pedestrian', count: 5, notes: 'Crossing zebra strip during dusk phase change' },
      { type: 'motorcycle', count: 4, notes: 'Two-wheelers filtering right of stopped sedan' },
      { type: 'car', count: 4, notes: 'Approaching stop line from eastbound lane' },
      { type: 'bicycle', count: 1, notes: 'Near outer curb lane' },
    ],
    conflictEvents: [
      {
        id: 'CF-101-A',
        timestampSec: 14.2,
        interactionCategory: 'Two-wheeler & Pedestrian',
        involvedUsers: ['motorcycle', 'pedestrian'],
        severity: 'High',
        relativeDistanceNote: 'Narrow lateral clearance observed inside marked crosswalk corridor',
        movementNote: 'Motorcycle continued filtering past a stationary sedan as a pedestrian cleared mid-lane',
        estimatedTtcSec: 1.4,
        abruptChangeObserved: true,
        repeatedPattern: true,
        observedEvidence:
          'DEMO DATA: Stationary sedan partially occluded the turning motorcycle approach; pedestrian step-out coincided with motorcycle entry onto zebra stripes.',
        modelInterpretation:
          'High-severity conflict indicator driven by lateral occlusion and non-yielding speed differential near active crosswalk.',
        uncertaintyNote:
          'Illustrative DEMO DATA TTC value — confirm against calibrated camera homography before engineering action.',
        frameIndex: 0,
      },
      {
        id: 'CF-101-B',
        timestampSec: 31.8,
        interactionCategory: 'Car & Pedestrian',
        involvedUsers: ['car', 'pedestrian'],
        severity: 'Medium',
        relativeDistanceNote: 'Vehicle decelerated close to crosswalk stop bar',
        movementNote: 'Late braking after pedestrian entered from shadowed curb side',
        estimatedTtcSec: 2.3,
        abruptChangeObserved: true,
        repeatedPattern: false,
        observedEvidence:
          'DEMO DATA: Reduced curb luminance observed on south approach edge; vehicle stopped ahead of marked pedestrian path.',
        modelInterpretation:
          'Moderate visibility-related conflict requiring dusk lighting audit.',
        uncertaintyNote: 'Illustrative demo record; actual stopping distance depends on surface friction.',
        frameIndex: 0,
      },
    ],
    overallSeverity: 'High',
    riskSummary:
      'DEMO DATA: Elevated dusk conflict risk involving two-wheelers bypassing yielded cars at an active pedestrian crosswalk.',
    evidenceSummary:
      'Two illustrative conflict interactions recorded within a 46-second evening sample window, centered on occlusion by queued vehicles and dim curb edges.',
    uncertaintySummary:
      'This is a clearly labeled DEMO DATA record used to demonstrate the NEVERMISS workflow. Upload real traffic footage in Video Investigator for live analysis.',
    additionalInfoNeeded: [
      'Signal phase timing logs for the dusk peak hour',
      'Calibrated ground-plane grid for verified TTC measurement',
      'Minimum 2 hours of peak and off-peak baseline footage',
    ],
    pipelineStages: buildDemoStages('Two illustrative conflicts evaluated (DEMO DATA).'),
    thumbnailUrl: SAMPLE_CROSSWALK_IMAGE,
    sampleFrameUrls: [SAMPLE_CROSSWALK_IMAGE, WELCOME_HERO_IMAGE],
    analysisEngineNote: 'DEMO DATA — Illustrative record for platform walkthrough.',
  },
  {
    id: 'NM-DEMO-102',
    filename: 'demo_fc_road_junction_evening.mp4',
    fileSizeBytes: 24110000,
    durationSec: 62,
    resolution: '1920x1080',
    location: {
      label: 'Fergusson College Rd 4-Way Junction, Pune (DEMO)',
      latitude: 18.5226,
      longitude: 73.8414,
      isUnspecified: false,
      roadContext: 'Mixed-traffic urban junction with bus bay and bicycle merge',
    },
    investigationDate: '2026-12-23',
    createdAt: '2026-12-23T17:20:00Z',
    processingStatus: 'Completed',
    analysisMode: 'demo',
    isDemoData: true,
    detectedRoadUsersTotal: 22,
    detectedByType: [
      { type: 'motorcycle', count: 8, notes: 'Dense weaving around transit bus turn radius' },
      { type: 'car', count: 7, notes: 'Box junction queuing during phase transition' },
      { type: 'pedestrian', count: 4, notes: 'Waiting on narrow corner refuge' },
      { type: 'bicycle', count: 2, notes: 'Merging diagonally across outbound turn' },
      { type: 'bus', count: 1, notes: 'Wide left turn occupying adjacent lane' },
    ],
    conflictEvents: [
      {
        id: 'CF-102-A',
        timestampSec: 19.5,
        interactionCategory: 'Bus & Two-wheeler',
        involvedUsers: ['bus', 'motorcycle'],
        severity: 'High',
        relativeDistanceNote: 'Two-wheeler entered bus blind-spot sweep during wide turn',
        movementNote: 'Scooter attempted inside overtake while bus rear axle encroached lane line',
        estimatedTtcSec: 1.6,
        abruptChangeObserved: true,
        repeatedPattern: true,
        observedEvidence:
          'DEMO DATA: Wide-turn sweep path intersected lane line adjacent to cluster of motorcycles waiting near yellow box.',
        modelInterpretation:
          'Repeated blind-spot encroachment pattern indicating need for turning-radius markings and advance stop box.',
        uncertaintyNote: 'Illustrative demo event; live sensor/camera calibration required for metric clearance.',
        frameIndex: 0,
      },
      {
        id: 'CF-102-B',
        timestampSec: 44.0,
        interactionCategory: 'Two-wheeler & Bicycle',
        involvedUsers: ['motorcycle', 'bicycle'],
        severity: 'Medium',
        relativeDistanceNote: 'Close parallel pass during green wave release',
        movementNote: 'Speed differential between departing scooter and cyclist entering outer lane',
        estimatedTtcSec: 2.5,
        abruptChangeObserved: false,
        repeatedPattern: true,
        observedEvidence:
          'DEMO DATA: Cyclist deviated slightly toward center to bypass curb obstruction.',
        modelInterpretation:
          'Potential recurring side-swipe friction zone caused by discontinuous cycle edge space.',
        uncertaintyNote: 'Illustrative demo record.',
        frameIndex: 0,
      },
    ],
    overallSeverity: 'High',
    riskSummary:
      'DEMO DATA: Recurring heavy-vehicle turning conflict and two-wheeler weaving in mixed evening traffic.',
    evidenceSummary:
      'Mixed-mode sample showing bus blind-spot sweep conflict and cyclist lateral displacement.',
    uncertaintySummary:
      'Labeled DEMO DATA. Do not cite these illustrative counts as empirical municipal crash statistics.',
    additionalInfoNeeded: [
      'Turning movement counts segmented by vehicle class',
      'Curbside parking and bus dwell duration observations',
    ],
    pipelineStages: buildDemoStages('Mixed-traffic junction conflicts evaluated (DEMO DATA).'),
    thumbnailUrl: SAMPLE_JUNCTION_IMAGE,
    sampleFrameUrls: [SAMPLE_JUNCTION_IMAGE],
    analysisEngineNote: 'DEMO DATA — Illustrative record for platform walkthrough.',
  },
  {
    id: 'NM-DEMO-103',
    filename: 'demo_rainy_avenue_crossing.mov',
    fileSizeBytes: 14950000,
    durationSec: 38,
    resolution: '1280x720',
    location: {
      label: 'Central Market Rainy Crossing, Mumbai (DEMO)',
      latitude: 19.0176,
      longitude: 72.8562,
      isUnspecified: false,
      roadContext: 'Wet asphalt signalized crossing with pedestrian umbrella group',
    },
    investigationDate: '2026-12-20',
    createdAt: '2026-12-20T20:10:00Z',
    processingStatus: 'Completed',
    analysisMode: 'demo',
    isDemoData: true,
    detectedRoadUsersTotal: 16,
    detectedByType: [
      { type: 'pedestrian', count: 8, notes: 'Group crossing under umbrellas in rain' },
      { type: 'car', count: 5, notes: 'Headlight glare reflections on wet surface' },
      { type: 'motorcycle', count: 2, notes: 'Braking earlier on slick zebra markings' },
      { type: 'bus', count: 1, notes: 'Approaching distant lane' },
    ],
    conflictEvents: [
      {
        id: 'CF-103-A',
        timestampSec: 11.4,
        interactionCategory: 'Car & Pedestrian',
        involvedUsers: ['car', 'pedestrian'],
        severity: 'Medium',
        relativeDistanceNote: 'Turning sedan paused within crosswalk approach zone',
        movementNote: 'Slow yield under reduced visibility and surface glare',
        estimatedTtcSec: 2.7,
        abruptChangeObserved: true,
        repeatedPattern: false,
        observedEvidence:
          'DEMO DATA: Wet pavement glare reduced contrast of pedestrians wearing dark outer layers.',
        modelInterpretation:
          'Moderate visibility friction during night rain; warrants high-retroreflectivity markings and overhead luminaire check.',
        uncertaintyNote: 'Illustrative demo observation.',
        frameIndex: 0,
      },
    ],
    overallSeverity: 'Medium',
    riskSummary:
      'DEMO DATA: Night rain visibility reduction producing delayed yielding near pedestrian crossing.',
    evidenceSummary:
      'One moderate yield-delay interaction observed in low-contrast wet asphalt conditions.',
    uncertaintySummary: 'DEMO DATA record only — replace with real site footage for assessment.',
    additionalInfoNeeded: ['Illuminance (lux) reading at zebra crossing center', 'Skid-resistance inspection'],
    pipelineStages: buildDemoStages('Night-rain visibility conflict evaluated (DEMO DATA).'),
    thumbnailUrl: WELCOME_HERO_IMAGE,
    sampleFrameUrls: [WELCOME_HERO_IMAGE],
    analysisEngineNote: 'DEMO DATA — Illustrative record for platform walkthrough.',
  },
  {
    id: 'NM-DEMO-104',
    filename: 'demo_unspecified_corridor_clip.mp4',
    fileSizeBytes: 9850000,
    durationSec: 29,
    resolution: '1280x720',
    location: {
      label: 'Unspecified location',
      latitude: null,
      longitude: null,
      isUnspecified: true,
      roadContext: 'No GPS coordinates or street address provided',
    },
    investigationDate: '2026-12-18',
    createdAt: '2026-12-18T11:30:00Z',
    processingStatus: 'Completed',
    analysisMode: 'demo',
    isDemoData: true,
    detectedRoadUsersTotal: 9,
    detectedByType: [
      { type: 'car', count: 5 },
      { type: 'motorcycle', count: 2 },
      { type: 'pedestrian', count: 1 },
      { type: 'truck', count: 1 },
    ],
    conflictEvents: [
      {
        id: 'CF-104-A',
        timestampSec: 16.0,
        interactionCategory: 'Truck & Two-wheeler',
        involvedUsers: ['truck', 'motorcycle'],
        severity: 'Low',
        relativeDistanceNote: 'Lane spacing remained adequate during steady-speed travel',
        movementNote: 'Minor lateral drift corrected without sudden braking',
        estimatedTtcSec: null,
        abruptChangeObserved: false,
        repeatedPattern: false,
        observedEvidence:
          'DEMO DATA: Routine parallel lane travel with slight drift; insufficient motion vector data for TTC.',
        modelInterpretation:
          'Low-severity monitoring event — not escalated as a critical near-miss.',
        uncertaintyNote: 'Location unspecified and camera height unknown; excluded from map pins.',
        frameIndex: 0,
      },
    ],
    overallSeverity: 'Low',
    riskSummary:
      'DEMO DATA: Low-severity routine traffic interaction with unspecified site coordinates.',
    evidenceSummary: 'Single low-priority spacing observation; omitted from Risk Map because GPS data is absent.',
    uncertaintySummary: 'Location unspecified — demonstrates how NEVERMISS avoids inventing GPS coordinates.',
    additionalInfoNeeded: ['Exact street address or verified coordinates', 'Camera mounting height'],
    pipelineStages: buildDemoStages('Routine low-severity interaction recorded (DEMO DATA).'),
    thumbnailUrl: SAMPLE_JUNCTION_IMAGE,
    sampleFrameUrls: [SAMPLE_JUNCTION_IMAGE],
    analysisEngineNote: 'DEMO DATA — Demonstrates honest handling of unspecified GPS locations.',
  },
];

export const DEMO_INTERVENTIONS: InterventionRecommendation[] = [
  {
    id: 'INT-DEMO-01',
    investigationId: 'NM-DEMO-101',
    locationLabel: '100 Feet Rd & 12th Main Crosswalk, Bengaluru (DEMO)',
    identifiedProblem:
      'Two-wheelers bypassing stationary queued cars at dusk encroach on active zebra crossings.',
    supportingEvidence:
      'DEMO DATA (NM-DEMO-101 / CF-101-A): Narrow lateral clearance observed when a turning motorcycle filtered past a yielded sedan while a pedestrian crossed.',
    proposedIntervention:
      'Install advance stop line setback (3–5m), painted motorcycle waiting box behind crosswalk, and high-visibility curb bollards to eliminate illegal filtering near pedestrians.',
    category: 'Pedestrian Crossing Visibility',
    expectedBenefit:
      'Improves mutual sightlines between approaching two-wheelers and stepping-off pedestrians.',
    priority: 'Immediate',
    status: 'Proposed',
    isDemoData: true,
    aiAssisted: true,
  },
  {
    id: 'INT-DEMO-02',
    investigationId: 'NM-DEMO-101',
    locationLabel: '100 Feet Rd & 12th Main Crosswalk, Bengaluru (DEMO)',
    identifiedProblem: 'Dim curb edges reduce pedestrian conspicuity during evening transition hours.',
    supportingEvidence:
      'DEMO DATA (NM-DEMO-101 / CF-101-B): Late vehicle braking coincided with pedestrian entry from shadowed curb side.',
    proposedIntervention:
      'Upgrade dedicated asymmetric warm-white overhead crosswalk luminaires aimed slightly forward of the zebra stripes.',
    category: 'Street Lighting',
    expectedBenefit: 'Creates clear silhouette contrast for pedestrians entering the roadway at dusk.',
    priority: 'High',
    status: 'Under Review',
    isDemoData: true,
    aiAssisted: true,
  },
  {
    id: 'INT-DEMO-03',
    investigationId: 'NM-DEMO-102',
    locationLabel: 'Fergusson College Rd 4-Way Junction, Pune (DEMO)',
    identifiedProblem: 'Two-wheelers entering transit bus blind-spot turning envelope inside junction.',
    supportingEvidence:
      'DEMO DATA (NM-DEMO-102 / CF-102-A): Wide turn rear-axle sweep intersected adjacent lane occupied by scooters.',
    proposedIntervention:
      'Stripe high-contrast turning envelope guide lines, add corner apron tactile markers, and evaluate leading pedestrian/cycle green interval.',
    category: 'Intersection Redesign',
    expectedBenefit: 'Reduces side-sweep and inside-overtake conflicts during mixed-mode turning phases.',
    priority: 'High',
    status: 'Proposed',
    isDemoData: true,
    aiAssisted: true,
  },
  {
    id: 'INT-DEMO-04',
    investigationId: 'NM-DEMO-103',
    locationLabel: 'Central Market Rainy Crossing, Mumbai (DEMO)',
    identifiedProblem: 'Glare and low contrast on wet asphalt delay turning vehicle yields.',
    supportingEvidence:
      'DEMO DATA (NM-DEMO-103 / CF-103-A): Delayed yield occurred during night rain with umbrella group crossing.',
    proposedIntervention:
      'Apply high-friction anti-skid crosswalk coating with wet-night retroreflective glass beads and add advance yellow flashing warning signs on approach.',
    category: 'Road Signage',
    expectedBenefit: 'Maintains crossing legibility and braking consistency during wet night conditions.',
    priority: 'Medium',
    status: 'Scheduled',
    isDemoData: true,
    aiAssisted: true,
  },
];

export const DEMO_ACTIVITY: ActivityItem[] = [
  {
    id: 'ACT-1',
    action: 'Flagged high-risk interaction (DEMO)',
    target: 'NM-DEMO-102 · Fergusson College Rd Junction',
    timestamp: '2026-12-23T17:22:00Z',
    severity: 'High',
    isDemoData: true,
  },
  {
    id: 'ACT-2',
    action: 'Completed demo walkthrough report',
    target: 'NM-DEMO-101 · 100 Feet Rd Crosswalk',
    timestamp: '2026-12-22T18:48:00Z',
    severity: 'High',
    isDemoData: true,
  },
  {
    id: 'ACT-3',
    action: 'Generated AI-assisted draft intervention',
    target: 'INT-DEMO-02 · Street Lighting Audit',
    timestamp: '2026-12-22T19:05:00Z',
    severity: 'Medium',
    isDemoData: true,
  },
  {
    id: 'ACT-4',
    action: 'Recorded unspecified-location sample',
    target: 'NM-DEMO-104 · Excluded from Risk Map pins',
    timestamp: '2026-12-18T11:32:00Z',
    severity: 'Low',
    isDemoData: true,
  },
];

export const INITIAL_NOTIFICATIONS: NotificationItem[] = [
  {
    id: 'NOTIF-1',
    title: 'Pipeline transparency active',
    detail: 'Sampled-frame AI inspection is ready; native OpenCV/YOLO weights are optional on this host.',
    timestamp: 'Just now',
    read: false,
    page: 'video-investigator',
  },
  {
    id: 'NOTIF-2',
    title: 'DEMO DATA active for preview',
    detail: 'You can toggle sample records off anytime inside Settings to start with a clean workspace.',
    timestamp: 'Today',
    read: false,
    page: 'settings',
  },
  {
    id: 'NOTIF-3',
    title: 'Firebase cloud sync awaiting approval',
    detail: 'Records persist in your browser session until you approve Firebase Authentication & Firestore setup.',
    timestamp: 'Today',
    read: true,
    page: 'settings',
  },
];
