// Shared types for the dashboard widgets bundle (GET /dashboard/widgets).

export type RiskLevel = 'critical' | 'high' | 'moderate' | 'low';

export interface RiskRow {
  patientId: string;
  name: string;
  status: string;
  bedNumber: string | null;
  roomNumber: string | null;
  roomType: string | null;
  floorNumber: number | null;
  heartRate: number | null;
  spO2: number | null;
  temperature: number | null;
  respiratoryRate: number | null;
  vitalAt: string | null;
  riskScore: number;
  riskLevel: RiskLevel;
  factors: string[];
  modelType: string;
  confidence: number | null;
}

export interface LiveVital {
  patientId: string | null;
  name?: string;
  bedNumber: string | null;
  heartRate: number | null;
  spO2: number | null;
  temperature: number | null;
  timestamp: string | null;
}

export interface TriageCard {
  patientId: string;
  name: string;
  bedNumber: string | null;
  floorNumber: number | null;
  status: string;
  heartRate: number | null;
  spO2: number | null;
  riskScore: number;
}

export interface DeteriorationRow {
  patientId: string;
  name: string;
  bedNumber: string | null;
  currentSpO2: number | null;
  predictedSpO2: number;
  dropPct: number | null;
  horizonMinutes: number;
  predictedAt: string;
  confidence: number;
  etaSeconds: number;
}

export interface AlertBucket {
  hour: string;
  label: string;
  total: number;
  critical: number;
  high: number;
  medium: number;
  low: number;
}

export interface FloorBed {
  bedNumber: string;
  roomNumber: string;
  roomType: string | null;
  bedStatus: string;
  patientName: string | null;
  patientStatus: string | null;
}

export interface FloorMap {
  floorNumber: number;
  name: string;
  beds: FloorBed[];
}

export interface HandoverConcern {
  name: string;
  bedNumber: string | null;
  status: string;
  riskScore: number;
  reason: string;
}

export interface Handover {
  shift: 'DAY' | 'EVENING' | 'NIGHT';
  criticalPatients: number;
  watchPatients: number;
  openAlerts: number;
  unacknowledgedAlerts: number;
  escalatedAlerts: number;
  admissionsToday: number;
  predictionsToday: number;
  deteriorationRisks: number;
  topConcerns: HandoverConcern[];
}

export interface DashboardWidgetsData {
  generatedAt: string;
  riskLeaderboard: RiskRow[];
  liveVitals: LiveVital[];
  triage: { critical: TriageCard[]; watch: TriageCard[]; stable: TriageCard[] };
  deterioration: DeteriorationRow[];
  alertActivity: { buckets: AlertBucket[]; total24h: number; critical24h: number };
  floorMap: FloorMap[];
  handover: Handover;
}

// ---------------------------------------------------------------------------
// Shared visual helpers
// ---------------------------------------------------------------------------

// Tailwind hex values used by the 3D scene and inline styles.
export const STATUS_HEX: Record<string, string> = {
  CRITICAL: '#ef4444',
  MODERATE: '#f59e0b',
  STABLE: '#22c55e',
  RECOVERING: '#3b82f6',
  DISCHARGED: '#94a3b8',
  EMPTY: '#cbd5e1',
};

export const RISK_LEVEL_HEX: Record<RiskLevel, string> = {
  critical: '#ef4444',
  high: '#f97316',
  moderate: '#eab308',
  low: '#22c55e',
};
