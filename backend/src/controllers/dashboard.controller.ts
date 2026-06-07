import { Response } from 'express';
import { AuthRequest } from '../middlewares/auth';
import { UserRole } from '../models';
import logger from '../utils/logger';
import { Patient, Alert, Bed, VitalSigns, Floor, Room, Doctor, Nurse, Prediction } from '../models';

// Get role-based dashboard data
export const getRoleBasedDashboard = async (req: AuthRequest, res: Response) => {
  try {
    const userRole = req.user?.role;
    
    switch (userRole) {
      case UserRole.ADMIN:
        return getDashboardStats(req, res);
      case UserRole.DOCTOR:
        return getDoctorDashboard(req, res);
      case UserRole.NURSE:
        return getNurseDashboard(req, res);
      default:
        return res.status(400).json({
          success: false,
          error: { message: 'Invalid user role', statusCode: 400 },
        });
    }
  } catch (error: any) {
    logger.error('Get role-based dashboard error:', error);
    res.status(500).json({
      success: false,
      error: { message: 'Failed to fetch dashboard', statusCode: 500 },
    });
  }
};

// Get dashboard statistics (ADMIN view)
export const getDashboardStats = async (req: AuthRequest, res: Response) => {
  try {
    const [
      totalPatients,
      activePatients,
      criticalPatients,
      activeAlerts,
      criticalAlerts,
      totalBeds,
      occupiedBeds,
    ] = await Promise.all([
      Patient.countDocuments(),
      Patient.countDocuments({
        status: { $in: ['ADMITTED', 'IN_TREATMENT', 'STABLE', 'CRITICAL'] },
      }),
      Patient.countDocuments({ status: 'CRITICAL' }),
      Alert.countDocuments({ status: { $in: ['PENDING', 'ACKNOWLEDGED', 'ESCALATED'] } }),
      Alert.countDocuments({
        status: { $in: ['PENDING', 'ACKNOWLEDGED', 'ESCALATED'] },
        severity: 'CRITICAL',
      }),
      Bed.countDocuments(),
      Bed.countDocuments({ status: 'OCCUPIED' }),
    ]);

    const occupancyRate = totalBeds > 0 ? (occupiedBeds / totalBeds) * 100 : 0;

    res.json({
      success: true,
      data: {
        role: 'ADMIN',
        patients: {
          total: totalPatients,
          active: activePatients,
          critical: criticalPatients,
        },
        alerts: {
          active: activeAlerts,
          critical: criticalAlerts,
        },
        beds: {
          total: totalBeds,
          occupied: occupiedBeds,
          available: totalBeds - occupiedBeds,
          occupancyRate: Math.round(occupancyRate * 10) / 10,
        },
      },
    });
  } catch (error: any) {
    logger.error('Get dashboard stats error:', error);
    res.status(500).json({
      success: false,
      error: { message: 'Failed to fetch dashboard stats', statusCode: 500 },
    });
  }
};

// Get doctor dashboard
export const getDoctorDashboard = async (req: AuthRequest, res: Response) => {
  try {
    if (!req.user?.id) {
      return res.status(401).json({
        success: false,
        error: { message: 'Authentication required', statusCode: 401 },
      });
    }

    // Get doctor's info and assigned patients
    const doctor = await Doctor.findById(req.user.id)
      .populate({
        path: 'patients',
        select: '_id firstName lastName status bed diagnosis',
        populate: {
          path: 'bed',
          populate: {
            path: 'room',
            populate: { path: 'floor' }
          }
        }
      })
      .lean();

    if (!doctor) {
      return res.status(404).json({
        success: false,
        error: { message: 'Doctor not found', statusCode: 404 },
      });
    }

    const patientIds = doctor.patients.map((p: any) => p._id);

    // Get doctor's patients stats
    const [
      totalAssignedPatients,
      criticalPatients,
      activeAlerts,
      criticalAlerts,
    ] = await Promise.all([
      Patient.countDocuments({ _id: { $in: patientIds } }),
      Patient.countDocuments({
        _id: { $in: patientIds },
        status: 'CRITICAL',
      }),
      Alert.countDocuments({
        patient: { $in: patientIds },
        status: { $in: ['PENDING', 'ACKNOWLEDGED', 'ESCALATED'] },
      }),
      Alert.countDocuments({
        patient: { $in: patientIds },
        status: { $in: ['PENDING', 'ACKNOWLEDGED', 'ESCALATED'] },
        severity: 'CRITICAL',
      }),
    ]);

    // Get doctor's recent alerts
    const recentAlerts = await Alert.find({
      patient: { $in: patientIds },
      status: { $in: ['PENDING', 'ACKNOWLEDGED', 'ESCALATED'] },
    })
      .limit(10)
      .sort({ timestamp: -1 })
      .populate({
        path: 'patient',
        select: '_id firstName lastName bed',
        populate: {
          path: 'bed',
          populate: {
            path: 'room',
            populate: { path: 'floor' }
          }
        }
      })
      .lean();

    res.json({
      success: true,
      data: {
        role: 'DOCTOR',
        doctor: {
          name: `${doctor.firstName} ${doctor.lastName}`,
          specialization: doctor.specialization,
          department: doctor.department,
          profilePicture: doctor.profilePicture || null,
        },
        patients: {
          total: totalAssignedPatients,
          critical: criticalPatients,
          list: doctor.patients,
        },
        alerts: {
          active: activeAlerts,
          critical: criticalAlerts,
          recent: recentAlerts,
        },
      },
    });
  } catch (error: any) {
    logger.error('Get doctor dashboard error:', error);
    res.status(500).json({
      success: false,
      error: { message: 'Failed to fetch doctor dashboard', statusCode: 500 },
    });
  }
};

// Get nurse dashboard
export const getNurseDashboard = async (req: AuthRequest, res: Response) => {
  try {
    if (!req.user?.id) {
      return res.status(401).json({
        success: false,
        error: { message: 'Authentication required', statusCode: 401 },
      });
    }

    // Get nurse's info
    const nurse = await Nurse.findById(req.user.id)
      .populate({
        path: 'patients',
        select: '_id firstName lastName status bed diagnosis',
        populate: {
          path: 'bed',
          populate: {
            path: 'room',
            populate: { path: 'floor' }
          }
        }
      })
      .populate({
        path: 'assignedFloor',
        populate: {
          path: 'rooms',
          populate: {
            path: 'beds',
            populate: {
              path: 'patient',
              select: '_id firstName lastName status',
            }
          }
        }
      })
      .lean();

    if (!nurse) {
      return res.status(404).json({
        success: false,
        error: { message: 'Nurse not found', statusCode: 404 },
      });
    }

    const patientIds = nurse.patients.map((p: any) => p._id);

    // Get nurse's patients stats
    const [
      totalAssignedPatients,
      criticalPatients,
      activeAlerts,
      criticalAlerts,
    ] = await Promise.all([
      Patient.countDocuments({ _id: { $in: patientIds } }),
      Patient.countDocuments({
        _id: { $in: patientIds },
        status: 'CRITICAL',
      }),
      Alert.countDocuments({
        patient: { $in: patientIds },
        status: { $in: ['PENDING', 'ACKNOWLEDGED', 'ESCALATED'] },
      }),
      Alert.countDocuments({
        patient: { $in: patientIds },
        status: { $in: ['PENDING', 'ACKNOWLEDGED', 'ESCALATED'] },
        severity: 'CRITICAL',
      }),
    ]);

    // Get nurse's recent alerts
    const recentAlerts = await Alert.find({
      patient: { $in: patientIds },
      status: { $in: ['PENDING', 'ACKNOWLEDGED', 'ESCALATED'] },
    })
      .limit(10)
      .sort({ timestamp: -1 })
      .populate({
        path: 'patient',
        select: '_id firstName lastName bed',
        populate: {
          path: 'bed',
          populate: {
            path: 'room',
            populate: { path: 'floor' }
          }
        }
      })
      .lean();

    // Get floor occupancy if assigned
    let floorOccupancy = null;
    if (nurse.assignedFloor) {
      const floor = nurse.assignedFloor as any;
      const rooms = Array.isArray(floor.rooms) ? floor.rooms : [];
      
      const totalBeds = rooms.reduce((sum: number, room: any) => {
        const beds = Array.isArray(room.beds) ? room.beds : [];
        return sum + beds.length;
      }, 0);
      
      const occupiedBeds = rooms.reduce((sum: number, room: any) => {
        const beds = Array.isArray(room.beds) ? room.beds : [];
        return sum + beds.filter((bed: any) => bed.status === 'OCCUPIED').length;
      }, 0);

      floorOccupancy = {
        floorNumber: floor.floorNumber,
        name: floor.name,
        totalBeds,
        occupiedBeds,
        availableBeds: totalBeds - occupiedBeds,
        occupancyRate: totalBeds > 0 ? Math.round((occupiedBeds / totalBeds) * 100) : 0,
      };
    }

    res.json({
      success: true,
      data: {
        role: 'NURSE',
        nurse: {
          name: `${nurse.firstName} ${nurse.lastName}`,
          shift: nurse.shift,
          certificationLevel: nurse.certificationLevel,
          department: nurse.department,
          profilePicture: nurse.profilePicture || null,
        },
        patients: {
          total: totalAssignedPatients,
          critical: criticalPatients,
          list: nurse.patients,
        },
        alerts: {
          active: activeAlerts,
          critical: criticalAlerts,
          recent: recentAlerts,
        },
        floorOccupancy,
      },
    });
  } catch (error: any) {
    logger.error('Get nurse dashboard error:', error);
    res.status(500).json({
      success: false,
      error: { message: 'Failed to fetch nurse dashboard', statusCode: 500 },
    });
  }
};

// Get recent alerts
export const getRecentAlerts = async (req: AuthRequest, res: Response) => {
  try {
    const { limit = 10 } = req.query;

    const alerts = await Alert.find({ status: { $in: ['PENDING', 'ACKNOWLEDGED', 'ESCALATED'] } })
      .limit(Number(limit))
      .sort({ timestamp: -1 })
      .populate({
        path: 'patient',
        select: '_id firstName lastName bed',
        populate: {
          path: 'bed',
          populate: {
            path: 'room',
            populate: { path: 'floor' }
          }
        }
      })
      .populate('vitalSigns')
      .lean();

    res.json({
      success: true,
      data: { alerts },
    });
  } catch (error: any) {
    logger.error('Get recent alerts error:', error);
    res.status(500).json({
      success: false,
      error: { message: 'Failed to fetch alerts', statusCode: 500 },
    });
  }
};

// Get patients overview
export const getPatientsOverview = async (req: AuthRequest, res: Response) => {
  try {
    // Group patients by status
    const patientsByStatus = await Patient.aggregate([
      {
        $group: {
          _id: '$status',
          count: { $sum: 1 }
        }
      },
      {
        $project: {
          status: '$_id',
          _count: '$count',
          _id: 0
        }
      }
    ]);

    // Get patients with active alerts
    const activeAlertIds = await Alert.distinct('patient', {
      status: { $in: ['PENDING', 'ACKNOWLEDGED', 'ESCALATED'] }
    });

    const patientsWithActiveAlerts = await Patient.find({
      _id: { $in: activeAlertIds },
      status: { $in: ['ADMITTED', 'IN_TREATMENT', 'STABLE', 'CRITICAL'] },
    })
      .select('_id firstName lastName status bed')
      .populate({
        path: 'bed',
        populate: {
          path: 'room',
          populate: { path: 'floor' }
        }
      })
      .limit(20)
      .lean();

    // Get latest alert for each patient
    const patientsWithAlerts = await Promise.all(
      patientsWithActiveAlerts.map(async (patient: any) => {
        const alerts = await Alert.find({
          patient: patient._id,
          status: { $in: ['PENDING', 'ACKNOWLEDGED', 'ESCALATED'] }
        })
          .sort({ timestamp: -1 })
          .limit(1)
          .lean();
        
        return {
          ...patient,
          alerts
        };
      })
    );

    res.json({
      success: true,
      data: {
        statusDistribution: patientsByStatus,
        patientsWithAlerts,
      },
    });
  } catch (error: any) {
    logger.error('Get patients overview error:', error);
    res.status(500).json({
      success: false,
      error: { message: 'Failed to fetch patients overview', statusCode: 500 },
    });
  }
};

// Get occupancy data
export const getOccupancyData = async (req: AuthRequest, res: Response) => {
  try {
    const floors = await Floor.find()
      .populate({
        path: 'rooms',
        populate: {
          path: 'beds'
        }
      })
      .lean();

    const occupancyByFloor = await Promise.all(floors.map(async (floor: any) => {
      const rooms = Array.isArray(floor.rooms) ? floor.rooms : [];
      
      const totalBeds = rooms.reduce((sum: number, room: any) => {
        const beds = Array.isArray(room.beds) ? room.beds : [];
        return sum + beds.length;
      }, 0);
      
      const occupiedBeds = rooms.reduce((sum: number, room: any) => {
        const beds = Array.isArray(room.beds) ? room.beds : [];
        return sum + beds.filter((bed: any) => bed.status === 'OCCUPIED').length;
      }, 0);

      return {
        floorId: floor._id,
        floorNumber: floor.floorNumber,
        name: floor.name,
        totalBeds,
        occupiedBeds,
        availableBeds: totalBeds - occupiedBeds,
        occupancyRate: totalBeds > 0 ? Math.round((occupiedBeds / totalBeds) * 100) : 0,
        rooms: rooms.map((room: any) => {
          const beds = Array.isArray(room.beds) ? room.beds : [];
          return {
            roomId: room._id,
            roomNumber: room.roomNumber,
            type: room.type,
            totalBeds: beds.length,
            occupiedBeds: beds.filter((bed: any) => bed.status === 'OCCUPIED').length,
          };
        }),
      };
    }));

    res.json({
      success: true,
      data: { floors: occupancyByFloor },
    });
  } catch (error: any) {
    logger.error('Get occupancy data error:', error);
    res.status(500).json({
      success: false,
      error: { message: 'Failed to fetch occupancy data', statusCode: 500 },
    });
  }
};

// ===========================================================================
// Dashboard widgets (hospital-wide) — powers the new dashboard widgets:
// risk leaderboard, live vitals, triage board, deterioration watchlist,
// 3D floor heatmap, alert activity timeline, and shift handover summary.
// ===========================================================================

const OPEN_ALERT_STATUSES = ['PENDING', 'ACKNOWLEDGED', 'ESCALATED'];

const startOfToday = (): Date => {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d;
};

const currentShift = (): 'DAY' | 'EVENING' | 'NIGHT' => {
  const h = new Date().getHours();
  if (h >= 7 && h < 15) return 'DAY';
  if (h >= 15 && h < 23) return 'EVENING';
  return 'NIGHT';
};

// Composite early-warning-style risk score (0-100) from status + latest vitals.
const computeRisk = (status: string, v: any) => {
  let score = 0;
  const factors: string[] = [];
  switch (status) {
    case 'CRITICAL': score += 55; break;
    case 'MODERATE': score += 30; break;
    case 'RECOVERING': score += 10; break;
    default: score += 5; // STABLE
  }
  if (v) {
    if (v.spO2 != null) {
      if (v.spO2 < 90) { score += 30; factors.push(`SpO2 ${v.spO2}%`); }
      else if (v.spO2 < 94) { score += 15; factors.push(`SpO2 ${v.spO2}%`); }
      else if (v.spO2 < 96) { score += 5; }
    }
    if (v.heartRate != null) {
      if (v.heartRate > 120) { score += 20; factors.push(`HR ${v.heartRate} bpm`); }
      else if (v.heartRate > 100) { score += 10; factors.push(`HR ${v.heartRate} bpm`); }
      else if (v.heartRate < 50) { score += 20; factors.push(`HR ${v.heartRate} bpm`); }
    }
    if (v.temperature != null) {
      if (v.temperature > 39) { score += 15; factors.push(`Temp ${v.temperature}°C`); }
      else if (v.temperature > 38) { score += 8; factors.push(`Temp ${v.temperature}°C`); }
    }
    if (v.respiratoryRate != null) {
      if (v.respiratoryRate > 24) { score += 12; factors.push(`RR ${v.respiratoryRate}`); }
      else if (v.respiratoryRate > 20) { score += 5; }
    }
    if (v.systolicBP != null && v.systolicBP < 90) { score += 12; factors.push(`SysBP ${v.systolicBP}`); }
  }
  score = Math.max(0, Math.min(100, Math.round(score)));
  const level = score >= 70 ? 'critical' : score >= 45 ? 'high' : score >= 25 ? 'moderate' : 'low';
  return { score, level, factors };
};

export const getDashboardWidgets = async (_req: AuthRequest, res: Response) => {
  try {
    const nowMs = Date.now();
    const today = startOfToday();
    const since24h = new Date(nowMs - 24 * 60 * 60 * 1000);

    // Admitted patients with their location (bed -> room -> floor).
    const patients = await Patient.find({
      bed: { $exists: true, $ne: null },
      status: { $ne: 'DISCHARGED' },
    })
      .select('_id firstName lastName status bed admissionDate')
      .populate({
        path: 'bed',
        select: 'bedNumber room',
        populate: { path: 'room', select: 'roomNumber type floor', populate: { path: 'floor', select: 'floorNumber name' } },
      })
      .lean();

    const patientIds = patients.map((p: any) => p._id);

    const [
      latestVitalsAgg,
      spo2PredAgg,
      riskPredAgg,
      recentAlerts,
      floors,
      openAlerts,
      unacknowledgedAlerts,
      escalatedAlerts,
      admissionsToday,
      predictionsToday,
    ] = await Promise.all([
      VitalSigns.aggregate([
        { $match: { patient: { $in: patientIds } } },
        { $sort: { timestamp: -1 } },
        { $group: { _id: '$patient', v: { $first: '$$ROOT' } } },
      ]),
      Prediction.aggregate([
        { $match: { patient: { $in: patientIds }, type: 'SPO2_FORECAST' } },
        { $sort: { timestamp: -1 } },
        { $group: { _id: '$patient', p: { $first: '$$ROOT' } } },
      ]),
      Prediction.aggregate([
        { $match: { patient: { $in: patientIds }, type: { $in: ['RISK_CLASSIFICATION', 'PATIENT_DETERIORATION'] } } },
        { $sort: { timestamp: -1 } },
        { $group: { _id: '$patient', p: { $first: '$$ROOT' } } },
      ]),
      Alert.find({ timestamp: { $gte: since24h } }).select('timestamp severity').lean(),
      Floor.find()
        .populate({
          path: 'rooms',
          select: 'roomNumber type beds',
          populate: { path: 'beds', select: 'bedNumber status patient', populate: { path: 'patient', select: 'firstName lastName status' } },
        })
        .lean(),
      Alert.countDocuments({ status: { $in: OPEN_ALERT_STATUSES } }),
      Alert.countDocuments({ status: 'PENDING' }),
      Alert.countDocuments({ status: 'ESCALATED' }),
      Patient.countDocuments({ admissionDate: { $gte: today } }),
      Prediction.countDocuments({ timestamp: { $gte: today } }),
    ]);

    const vitalByPatient = new Map<string, any>();
    latestVitalsAgg.forEach((r: any) => vitalByPatient.set(String(r._id), r.v));
    const spo2ByPatient = new Map<string, any>();
    spo2PredAgg.forEach((r: any) => spo2ByPatient.set(String(r._id), r.p));
    const riskPredByPatient = new Map<string, any>();
    riskPredAgg.forEach((r: any) => riskPredByPatient.set(String(r._id), r.p));

    // Enrich each patient with location, latest vitals and computed risk.
    const enriched = patients.map((p: any) => {
      const bed = p.bed || {};
      const room = bed.room || {};
      const floor = room.floor || {};
      const v = vitalByPatient.get(String(p._id));
      const risk = computeRisk(p.status, v);
      const riskPred = riskPredByPatient.get(String(p._id));
      return {
        patientId: String(p._id),
        name: `${p.firstName} ${p.lastName}`,
        status: p.status,
        bedNumber: bed.bedNumber || null,
        roomNumber: room.roomNumber || null,
        roomType: room.type || null,
        floorNumber: floor.floorNumber ?? null,
        heartRate: v?.heartRate ?? null,
        spO2: v?.spO2 ?? null,
        temperature: v?.temperature ?? null,
        respiratoryRate: v?.respiratoryRate ?? null,
        vitalAt: v?.timestamp ?? null,
        riskScore: risk.score,
        riskLevel: risk.level,
        factors: risk.factors,
        modelType: riskPred?.modelType || 'Composite EWS',
        confidence: riskPred?.confidence ?? null,
      };
    });

    // 1) Risk leaderboard — top 10 by composite risk score.
    const riskLeaderboard = [...enriched].sort((a, b) => b.riskScore - a.riskScore).slice(0, 10);

    // 2) Live vitals — latest 16 readings (socket pushes keep this fresh).
    const liveVitals = enriched
      .filter((e) => e.vitalAt)
      .sort((a, b) => new Date(b.vitalAt as any).getTime() - new Date(a.vitalAt as any).getTime())
      .slice(0, 16)
      .map((e) => ({
        patientId: e.patientId, name: e.name, bedNumber: e.bedNumber,
        heartRate: e.heartRate, spO2: e.spO2, temperature: e.temperature, timestamp: e.vitalAt,
      }));

    // 3) Triage board — Critical / Watch / Stable columns.
    const triage: Record<'critical' | 'watch' | 'stable', any[]> = { critical: [], watch: [], stable: [] };
    enriched.forEach((e) => {
      const card = {
        patientId: e.patientId, name: e.name, bedNumber: e.bedNumber, floorNumber: e.floorNumber,
        status: e.status, heartRate: e.heartRate, spO2: e.spO2, riskScore: e.riskScore,
      };
      if (e.status === 'CRITICAL') triage.critical.push(card);
      else if (e.status === 'MODERATE') triage.watch.push(card);
      else triage.stable.push(card); // STABLE + RECOVERING
    });
    (Object.keys(triage) as Array<keyof typeof triage>).forEach((k) => triage[k].sort((a, b) => b.riskScore - a.riskScore));

    // 4) Deterioration watchlist — patients forecast to drop below 94% SpO2.
    const deterioration = patients
      .map((p: any) => {
        const pred = spo2ByPatient.get(String(p._id));
        if (!pred) return null;
        const predictedSpO2 = Math.round(pred.predictedValue * 10) / 10;
        if (predictedSpO2 >= 94) return null;
        const v = vitalByPatient.get(String(p._id));
        const currentSpO2 = (pred.inputData && pred.inputData.current_spo2) ?? v?.spO2 ?? null;
        const bed = p.bed || {};
        const horizonMinutes = pred.timeHorizon || 30;
        const etaSeconds = Math.round((new Date(pred.timestamp).getTime() + horizonMinutes * 60000 - nowMs) / 1000);
        return {
          patientId: String(p._id),
          name: `${p.firstName} ${p.lastName}`,
          bedNumber: bed.bedNumber || null,
          currentSpO2: currentSpO2 != null ? Math.round(currentSpO2 * 10) / 10 : null,
          predictedSpO2,
          dropPct: currentSpO2 != null ? Math.round((currentSpO2 - predictedSpO2) * 10) / 10 : null,
          horizonMinutes,
          predictedAt: pred.timestamp,
          confidence: pred.confidence,
          etaSeconds,
        };
      })
      .filter(Boolean)
      .sort((a: any, b: any) => a.predictedSpO2 - b.predictedSpO2)
      .slice(0, 8);

    // 5) Alert activity — 24 hourly buckets (bucketed in JS to avoid TZ skew).
    const buckets: Array<{ hour: string; label: string; total: number; critical: number; high: number; medium: number; low: number }> = [];
    const bucketIndex = new Map<number, number>();
    for (let i = 23; i >= 0; i--) {
      const d = new Date(nowMs - i * 60 * 60 * 1000);
      d.setMinutes(0, 0, 0);
      bucketIndex.set(d.getTime(), buckets.length);
      buckets.push({
        hour: d.toISOString(),
        label: `${String(d.getHours()).padStart(2, '0')}:00`,
        total: 0, critical: 0, high: 0, medium: 0, low: 0,
      });
    }
    recentAlerts.forEach((a: any) => {
      const d = new Date(a.timestamp);
      d.setMinutes(0, 0, 0);
      const idx = bucketIndex.get(d.getTime());
      if (idx == null) return;
      buckets[idx].total += 1;
      const sev = String(a.severity || '').toLowerCase();
      if (sev === 'critical') buckets[idx].critical += 1;
      else if (sev === 'high') buckets[idx].high += 1;
      else if (sev === 'medium') buckets[idx].medium += 1;
      else buckets[idx].low += 1;
    });
    const total24h = recentAlerts.length;
    const critical24h = recentAlerts.filter((a: any) => String(a.severity).toUpperCase() === 'CRITICAL').length;

    // 6) Floor heatmap — every bed with its patient status, grouped by floor.
    const floorMap = (floors as any[])
      .sort((a, b) => (a.floorNumber || 0) - (b.floorNumber || 0))
      .map((f: any) => {
        const rooms = Array.isArray(f.rooms) ? f.rooms : [];
        const beds: any[] = [];
        rooms.forEach((r: any) => {
          (Array.isArray(r.beds) ? r.beds : []).forEach((b: any) => {
            beds.push({
              bedNumber: b.bedNumber,
              roomNumber: r.roomNumber,
              roomType: r.type,
              bedStatus: b.status,
              patientName: b.patient ? `${b.patient.firstName} ${b.patient.lastName}` : null,
              patientStatus: b.patient ? b.patient.status : null,
            });
          });
        });
        return { floorNumber: f.floorNumber, name: f.name, beds };
      });

    // 7) Shift handover summary.
    const handover = {
      shift: currentShift(),
      criticalPatients: triage.critical.length,
      watchPatients: triage.watch.length,
      openAlerts,
      unacknowledgedAlerts,
      escalatedAlerts,
      admissionsToday,
      predictionsToday,
      deteriorationRisks: deterioration.length,
      topConcerns: riskLeaderboard.slice(0, 3).map((r) => ({
        name: r.name,
        bedNumber: r.bedNumber,
        status: r.status,
        riskScore: r.riskScore,
        reason: r.factors[0] || 'Elevated composite risk',
      })),
    };

    res.json({
      success: true,
      data: {
        generatedAt: new Date().toISOString(),
        riskLeaderboard,
        liveVitals,
        triage,
        deterioration,
        alertActivity: { buckets, total24h, critical24h },
        floorMap,
        handover,
      },
    });
  } catch (error: any) {
    logger.error('Get dashboard widgets error:', error);
    res.status(500).json({
      success: false,
      error: { message: 'Failed to fetch dashboard widgets', statusCode: 500 },
    });
  }
};

// ===========================================================================
// Scoped widgets for DOCTOR / NURSE — same building blocks as the admin
// widgets, but limited to the logged-in user's assigned patients (and, for a
// nurse, her assigned floor). Powers DoctorWidgets / NurseWidgets.
// ===========================================================================

const VITALS_OVERDUE_SEC = 45 * 60; // 45 min without a reading => overdue

export const getMyWidgets = async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user?.id;
    const role = req.user?.role;
    if (!userId) {
      return res.status(401).json({ success: false, error: { message: 'Authentication required', statusCode: 401 } });
    }

    let patientIds: any[] = [];
    let assignedFloorId: any = null;
    if (role === UserRole.DOCTOR) {
      const d = await Doctor.findById(userId).select('patients').lean();
      patientIds = ((d?.patients as any[]) || []);
    } else if (role === UserRole.NURSE) {
      const n = await Nurse.findById(userId).select('patients assignedFloor').lean();
      patientIds = ((n?.patients as any[]) || []);
      assignedFloorId = (n as any)?.assignedFloor || null;
    } else {
      return res.status(400).json({ success: false, error: { message: 'Scoped widgets are for doctors and nurses', statusCode: 400 } });
    }

    const nowMs = Date.now();
    const today = startOfToday();

    const patients = await Patient.find({ _id: { $in: patientIds }, status: { $ne: 'DISCHARGED' } })
      .select('_id firstName lastName status bed admissionDate')
      .populate({
        path: 'bed',
        select: 'bedNumber room',
        populate: { path: 'room', select: 'roomNumber type floor', populate: { path: 'floor', select: 'floorNumber name' } },
      })
      .lean();

    const activeIds = patients.map((p: any) => p._id);

    const [vitalsAgg, spo2PredAgg, riskPredAgg, openAlertDocs, floorDoc, predictionsToday] = await Promise.all([
      VitalSigns.aggregate([
        { $match: { patient: { $in: activeIds } } },
        { $sort: { timestamp: -1 } },
        { $group: { _id: '$patient', items: { $push: { t: '$timestamp', hr: '$heartRate', spo2: '$spO2', temp: '$temperature', rr: '$respiratoryRate', sys: '$systolicBP' } } } },
        { $project: { items: { $slice: ['$items', 12] } } },
      ]),
      Prediction.aggregate([
        { $match: { patient: { $in: activeIds }, type: 'SPO2_FORECAST' } },
        { $sort: { timestamp: -1 } },
        { $group: { _id: '$patient', p: { $first: '$$ROOT' } } },
      ]),
      Prediction.aggregate([
        { $match: { patient: { $in: activeIds }, type: { $in: ['RISK_CLASSIFICATION', 'PATIENT_DETERIORATION'] } } },
        { $sort: { timestamp: -1 } },
        { $group: { _id: '$patient', p: { $first: '$$ROOT' } } },
      ]),
      Alert.find({ patient: { $in: activeIds }, status: { $in: OPEN_ALERT_STATUSES } })
        .sort({ timestamp: -1 })
        .limit(30)
        .populate({ path: 'patient', select: 'firstName lastName bed', populate: { path: 'bed', select: 'bedNumber' } })
        .lean(),
      assignedFloorId
        ? Floor.findById(assignedFloorId)
            .populate({ path: 'rooms', select: 'roomNumber type beds', populate: { path: 'beds', select: 'bedNumber status patient', populate: { path: 'patient', select: 'firstName lastName status' } } })
            .lean()
        : Promise.resolve(null),
      Prediction.countDocuments({ patient: { $in: activeIds }, timestamp: { $gte: today } }),
    ]);

    const vitalsByPatient = new Map<string, any[]>();
    vitalsAgg.forEach((r: any) => vitalsByPatient.set(String(r._id), r.items)); // newest-first
    const spo2ByPatient = new Map<string, any>();
    spo2PredAgg.forEach((r: any) => spo2ByPatient.set(String(r._id), r.p));
    const riskPredByPatient = new Map<string, any>();
    riskPredAgg.forEach((r: any) => riskPredByPatient.set(String(r._id), r.p));

    // Roster — one row per active patient with latest vitals, risk and a sparkline.
    const roster = patients.map((p: any) => {
      const items = vitalsByPatient.get(String(p._id)) || [];
      const latest = items[0] || null;
      const v = latest
        ? { spO2: latest.spo2, heartRate: latest.hr, temperature: latest.temp, respiratoryRate: latest.rr, systolicBP: latest.sys }
        : null;
      const risk = computeRisk(p.status, v);
      const riskPred = riskPredByPatient.get(String(p._id));
      const bed = p.bed || {};
      const room = bed.room || {};
      const floor = room.floor || {};
      const lastVitalAgeSec = latest ? Math.round((nowMs - new Date(latest.t).getTime()) / 1000) : null;
      const sparkline = [...items].reverse().map((it: any) => ({ hr: it.hr, spo2: it.spo2 }));
      return {
        patientId: String(p._id),
        name: `${p.firstName} ${p.lastName}`,
        status: p.status,
        bedNumber: bed.bedNumber || null,
        roomNumber: room.roomNumber || null,
        roomType: room.type || null,
        floorNumber: floor.floorNumber ?? null,
        heartRate: v?.heartRate ?? null,
        spO2: v?.spO2 ?? null,
        temperature: v?.temperature ?? null,
        respiratoryRate: v?.respiratoryRate ?? null,
        vitalAt: latest?.t ?? null,
        lastVitalAgeSec,
        riskScore: risk.score,
        riskLevel: risk.level,
        factors: risk.factors,
        modelType: riskPred?.modelType || 'Composite EWS',
        confidence: riskPred?.confidence ?? null,
        sparkline,
      };
    });

    const riskLeaderboard = [...roster].sort((a, b) => b.riskScore - a.riskScore).slice(0, 8);

    const deterioration = patients
      .map((p: any) => {
        const pred = spo2ByPatient.get(String(p._id));
        if (!pred) return null;
        const predictedSpO2 = Math.round(pred.predictedValue * 10) / 10;
        if (predictedSpO2 >= 94) return null;
        const items = vitalsByPatient.get(String(p._id)) || [];
        const currentSpO2 = (pred.inputData && pred.inputData.current_spo2) ?? items[0]?.spo2 ?? null;
        const bed = p.bed || {};
        const horizonMinutes = pred.timeHorizon || 30;
        const etaSeconds = Math.round((new Date(pred.timestamp).getTime() + horizonMinutes * 60000 - nowMs) / 1000);
        return {
          patientId: String(p._id),
          name: `${p.firstName} ${p.lastName}`,
          bedNumber: bed.bedNumber || null,
          currentSpO2: currentSpO2 != null ? Math.round(currentSpO2 * 10) / 10 : null,
          predictedSpO2,
          dropPct: currentSpO2 != null ? Math.round((currentSpO2 - predictedSpO2) * 10) / 10 : null,
          horizonMinutes,
          predictedAt: pred.timestamp,
          confidence: pred.confidence,
          etaSeconds,
        };
      })
      .filter(Boolean)
      .sort((a: any, b: any) => a.predictedSpO2 - b.predictedSpO2)
      .slice(0, 6);

    const alertInbox = (openAlertDocs as any[]).map((a) => ({
      _id: String(a._id),
      patientName: a.patient ? `${a.patient.firstName} ${a.patient.lastName}` : '—',
      bedNumber: a.patient?.bed?.bedNumber || null,
      type: a.type,
      severity: a.severity,
      status: a.status,
      message: a.message,
      timestamp: a.timestamp,
    }));

    const medsDue = alertInbox.filter((a) => a.type === 'MEDICATION_DUE');

    const vitalsOverdue = roster
      .filter((r) => r.lastVitalAgeSec == null || r.lastVitalAgeSec > VITALS_OVERDUE_SEC)
      .map((r) => ({ patientId: r.patientId, name: r.name, bedNumber: r.bedNumber, lastVitalAgeSec: r.lastVitalAgeSec }))
      .sort((a, b) => (b.lastVitalAgeSec ?? Number.MAX_SAFE_INTEGER) - (a.lastVitalAgeSec ?? Number.MAX_SAFE_INTEGER));

    let floorMap: any = null;
    if (floorDoc) {
      const f = floorDoc as any;
      const rooms = Array.isArray(f.rooms) ? f.rooms : [];
      const beds: any[] = [];
      rooms.forEach((r: any) => {
        (Array.isArray(r.beds) ? r.beds : []).forEach((b: any) => {
          beds.push({
            bedNumber: b.bedNumber,
            roomNumber: r.roomNumber,
            roomType: r.type,
            bedStatus: b.status,
            patientName: b.patient ? `${b.patient.firstName} ${b.patient.lastName}` : null,
            patientStatus: b.patient ? b.patient.status : null,
          });
        });
      });
      floorMap = { floorNumber: f.floorNumber, name: f.name, beds };
    }

    const handover = {
      shift: currentShift(),
      criticalPatients: roster.filter((r) => r.status === 'CRITICAL').length,
      watchPatients: roster.filter((r) => r.status === 'MODERATE').length,
      openAlerts: alertInbox.length,
      unacknowledgedAlerts: alertInbox.filter((a) => a.status === 'PENDING').length,
      escalatedAlerts: alertInbox.filter((a) => a.status === 'ESCALATED').length,
      admissionsToday: patients.filter((p: any) => p.admissionDate && new Date(p.admissionDate) >= today).length,
      predictionsToday,
      deteriorationRisks: deterioration.length,
      topConcerns: riskLeaderboard.slice(0, 3).map((r) => ({
        name: r.name, bedNumber: r.bedNumber, status: r.status, riskScore: r.riskScore,
        reason: r.factors[0] || 'Elevated composite risk',
      })),
    };

    res.json({
      success: true,
      data: {
        generatedAt: new Date().toISOString(),
        role,
        scope: {
          patientCount: roster.length,
          floor: floorMap ? { number: floorMap.floorNumber, name: floorMap.name } : null,
        },
        roster,
        riskLeaderboard,
        deterioration,
        alertInbox,
        tasks: { medsDue, vitalsOverdue },
        floorMap,
        handover,
      },
    });
  } catch (error: any) {
    logger.error('Get my widgets error:', error);
    res.status(500).json({
      success: false,
      error: { message: 'Failed to fetch scoped widgets', statusCode: 500 },
    });
  }
};
