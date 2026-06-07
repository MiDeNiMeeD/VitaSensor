// Types for the scoped doctor/nurse widgets (GET /dashboard/my-widgets).
import type { RiskRow, DeteriorationRow, FloorMap, Handover } from './types';

export interface SparkPoint {
  hr: number | null;
  spo2: number | null;
}

export interface RosterRow extends RiskRow {
  lastVitalAgeSec: number | null;
  sparkline: SparkPoint[];
}

export interface InboxAlert {
  _id: string;
  patientName: string;
  bedNumber: string | null;
  type: string;
  severity: string;
  status: string;
  message: string;
  timestamp: string;
}

export interface VitalsOverdueRow {
  patientId: string;
  name: string;
  bedNumber: string | null;
  lastVitalAgeSec: number | null;
}

export interface MyWidgetsData {
  generatedAt: string;
  role: 'DOCTOR' | 'NURSE';
  scope: { patientCount: number; floor: { number: number; name: string } | null };
  roster: RosterRow[];
  riskLeaderboard: RiskRow[];
  deterioration: DeteriorationRow[];
  alertInbox: InboxAlert[];
  tasks: { medsDue: InboxAlert[]; vitalsOverdue: VitalsOverdueRow[] };
  floorMap: FloorMap | null;
  handover: Handover;
}
