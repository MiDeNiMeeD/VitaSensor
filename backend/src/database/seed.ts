import mongoose from 'mongoose';
import { connectDatabase, disconnectDatabase } from '../config/database';
import {
  User, Admin, Doctor, Nurse, UserRole,
  Hospital, Floor, Room, Bed, Patient,
  VitalSigns, Alert, Prediction, MedicalProtocol,
  Intervention, Report,
  Gender, PatientStatus, RoomType, BedStatus,
  AlertType, AlertSeverity, AlertStatus, ShiftType,
  PredictionType
} from '../models';

// ---------------------------------------------------------------------------
// Scale configuration (override via env vars, e.g. SEED_PATIENTS=200)
// ---------------------------------------------------------------------------
const CONFIG = {
  doctors: Number(process.env.SEED_DOCTORS) || 12,            // total doctors
  nurses: Number(process.env.SEED_NURSES) || 24,              // total nurses
  icuRooms: Number(process.env.SEED_ICU_ROOMS) || 12,         // 2 beds each
  wardRooms: Number(process.env.SEED_WARD_ROOMS) || 25,       // 4 beds each
  emergencyRooms: Number(process.env.SEED_ER_ROOMS) || 8,     // 3 beds each
  patients: Number(process.env.SEED_PATIENTS) || 80,          // total patients
  vitalsPerPatient: Number(process.env.SEED_VITALS) || 48,    // time-series points (~24h @ 30min)
  predictionsPerPatient: Number(process.env.SEED_PREDICTIONS) || 3,
};

// ---------------------------------------------------------------------------
// Tiny deterministic-ish random helpers (plain Math.random is fine here)
// ---------------------------------------------------------------------------
const FIRST_NAMES = [
  'Robert', 'Maria', 'James', 'Linda', 'Michael', 'Patricia', 'David', 'Jennifer',
  'William', 'Elizabeth', 'Richard', 'Barbara', 'Joseph', 'Susan', 'Thomas', 'Jessica',
  'Charles', 'Sarah', 'Daniel', 'Karen', 'Matthew', 'Nancy', 'Anthony', 'Lisa',
  'Mark', 'Margaret', 'Donald', 'Sandra', 'Steven', 'Ashley', 'Paul', 'Kimberly',
  'Andrew', 'Emily', 'Joshua', 'Donna', 'Kenneth', 'Michelle', 'Kevin', 'Carol',
  'Omar', 'Fatima', 'Youssef', 'Amina', 'Khaled', 'Leila', 'Hassan', 'Nadia',
];
const LAST_NAMES = [
  'Williams', 'Garcia', 'Smith', 'Johnson', 'Brown', 'Jones', 'Miller', 'Davis',
  'Rodriguez', 'Martinez', 'Hernandez', 'Lopez', 'Gonzalez', 'Wilson', 'Anderson',
  'Thomas', 'Taylor', 'Moore', 'Jackson', 'Martin', 'Lee', 'Perez', 'Thompson',
  'White', 'Harris', 'Sanchez', 'Clark', 'Ramirez', 'Lewis', 'Robinson',
  'Benali', 'Haddad', 'Cherif', 'Mansour', 'Toumi', 'Bouazizi',
];
const BLOOD_TYPES = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];
const DIAGNOSES = [
  'Acute Myocardial Infarction', 'Pneumonia', 'Sepsis', 'Congestive Heart Failure',
  'COPD Exacerbation', 'Stroke', 'Diabetic Ketoacidosis', 'Acute Renal Failure',
  'Post-operative Recovery', 'Severe Asthma', 'Hypertensive Crisis', 'Bronchitis',
  'Gastrointestinal Bleed', 'Pulmonary Embolism', 'Fracture - Femur', 'Appendicitis',
];
const HISTORIES = [
  'Hypertension, Diabetes', 'Asthma', 'None significant', 'Smoker, COPD',
  'Coronary artery disease', 'Chronic kidney disease', 'Obesity', 'Atrial fibrillation',
];
const ALLERGY_POOL = ['Penicillin', 'Latex', 'Aspirin', 'Sulfa', 'Iodine', 'Peanuts'];
const SPECIALIZATIONS = [
  'Cardiologist', 'Pulmonologist', 'Neurologist', 'Nephrologist', 'Intensivist',
  'General Surgeon', 'Internist', 'Endocrinologist', 'Anesthesiologist',
];
const DEPARTMENTS = ['Cardiology', 'Pulmonology', 'ICU', 'Emergency', 'Neurology', 'General Ward', 'Surgery'];

// Male first names (subset of FIRST_NAMES) — used to pick a gender-matching avatar
const MALE_NAMES = new Set([
  'Robert', 'James', 'Michael', 'David', 'William', 'Richard', 'Joseph', 'Thomas',
  'Charles', 'Daniel', 'Matthew', 'Anthony', 'Mark', 'Donald', 'Steven', 'Paul',
  'Andrew', 'Joshua', 'Kenneth', 'Kevin', 'Omar', 'Youssef', 'Khaled', 'Hassan',
]);
// Realistic portrait avatars from randomuser.me (static CDN). Unique per gender.
const avatarCounters = { men: 0, women: 0 };
const avatarFor = (firstName: string): string => {
  const g = MALE_NAMES.has(firstName) ? 'men' : 'women';
  const n = avatarCounters[g]++ % 100;
  return `https://randomuser.me/api/portraits/${g}/${n}.jpg`;
};
// Patients carry an explicit gender, so match the avatar to it (OTHER -> neutral "lego").
const patientAvatarCounters = { men: 0, women: 0, lego: 0 };
const avatarForGender = (gender: Gender): string => {
  const g = gender === Gender.MALE ? 'men' : gender === Gender.FEMALE ? 'women' : 'lego';
  const max = g === 'lego' ? 10 : 100;
  const n = patientAvatarCounters[g]++ % max;
  return `https://randomuser.me/api/portraits/${g}/${n}.jpg`;
};

const randInt = (min: number, max: number) => Math.floor(Math.random() * (max - min + 1)) + min;
const randFloat = (min: number, max: number, dp = 1) =>
  Number((Math.random() * (max - min) + min).toFixed(dp));
const pick = <T>(arr: T[]): T => arr[Math.floor(Math.random() * arr.length)];
const pickSome = <T>(arr: T[], max: number): T[] => {
  const n = randInt(0, max);
  const copy = [...arr];
  const out: T[] = [];
  for (let i = 0; i < n && copy.length; i++) out.push(copy.splice(randInt(0, copy.length - 1), 1)[0]);
  return out;
};
const daysAgo = (d: number) => new Date(Date.now() - d * 24 * 60 * 60 * 1000);

async function main() {
  console.log('🌱 Starting database seeding (LARGE dataset)...');
  console.log(`   Config: ${CONFIG.patients} patients, ${CONFIG.vitalsPerPatient} vitals each, ${CONFIG.doctors} doctors, ${CONFIG.nurses} nurses`);

  await connectDatabase();

  // Clear existing data
  await Promise.all([
    User.deleteMany({}),
    Hospital.deleteMany({}),
    Floor.deleteMany({}),
    Room.deleteMany({}),
    Bed.deleteMany({}),
    Patient.deleteMany({}),
    VitalSigns.deleteMany({}),
    Alert.deleteMany({}),
    Prediction.deleteMany({}),
    MedicalProtocol.deleteMany({}),
    Intervention.deleteMany({}),
    Report.deleteMany({}),
  ]);
  console.log('✅ Cleared existing data');

  // -------------------------------------------------------------------------
  // Admin
  // -------------------------------------------------------------------------
  const adminUser = await Admin.create({
    email: 'admin@hospital.com',
    password: 'password123',
    firstName: 'Admin',
    lastName: 'User',
    phone: '+1234567890',
    role: UserRole.ADMIN,
    isActive: true,
    permissions: ['ALL'],
  });
  console.log('✅ Created Admin user');

  // -------------------------------------------------------------------------
  // Doctors (first two keep canonical credentials)
  // -------------------------------------------------------------------------
  const doctors: any[] = [];
  for (let i = 0; i < CONFIG.doctors; i++) {
    const email =
      i === 0 ? 'doctor@hospital.com' :
      i === 1 ? 'doctor2@hospital.com' :
      `doctor${i + 1}@hospital.com`;
    const docFirstName = pick(FIRST_NAMES);
    const doc = await Doctor.create({
      email,
      password: 'password123',
      firstName: docFirstName,
      lastName: pick(LAST_NAMES),
      phone: `+1234${(560000 + i).toString()}`,
      profilePicture: avatarFor(docFirstName),
      role: UserRole.DOCTOR,
      isActive: true,
      specialization: pick(SPECIALIZATIONS),
      licenseNumber: `DOC${(100000 + i).toString()}`,
      department: pick(DEPARTMENTS),
      patients: [],
    });
    doctors.push(doc);
  }
  console.log(`✅ Created ${doctors.length} Doctors`);

  // -------------------------------------------------------------------------
  // Nurses (first two keep canonical credentials)
  // -------------------------------------------------------------------------
  const nurses: any[] = [];
  const shifts = [ShiftType.DAY, ShiftType.NIGHT, ShiftType.EVENING];
  for (let i = 0; i < CONFIG.nurses; i++) {
    const email =
      i === 0 ? 'nurse@hospital.com' :
      i === 1 ? 'nurse2@hospital.com' :
      `nurse${i + 1}@hospital.com`;
    const nurseFirstName = pick(FIRST_NAMES);
    const nurse = await Nurse.create({
      email,
      password: 'password123',
      firstName: nurseFirstName,
      lastName: pick(LAST_NAMES),
      phone: `+1234${(570000 + i).toString()}`,
      profilePicture: avatarFor(nurseFirstName),
      role: UserRole.NURSE,
      isActive: true,
      certificationLevel: pick(['RN', 'LPN', 'CNA', 'BSN']),
      department: pick(DEPARTMENTS),
      shift: shifts[i % shifts.length],
      patients: [],
    });
    nurses.push(nurse);
  }
  console.log(`✅ Created ${nurses.length} Nurses`);

  // -------------------------------------------------------------------------
  // Hospital
  // -------------------------------------------------------------------------
  const hospital = await Hospital.create({
    name: 'Smart Hospital Center',
    address: '123 Medical Boulevard',
    city: 'Healthcare City',
    state: 'HC',
    zipCode: '12345',
    country: 'Country',
    phoneNumber: '+1234567800',
    email: 'contact@smarthospital.com',
    capacity: 500,
    createdBy: adminUser._id,
    floors: [],
  });
  console.log('✅ Created Hospital');

  // -------------------------------------------------------------------------
  // Floors
  // -------------------------------------------------------------------------
  const floorEmergency = await Floor.create({
    floorNumber: 1, name: 'Ground Floor - Emergency', hospital: hospital._id,
    createdBy: adminUser._id, rooms: [], assignedNurses: [],
  });
  const floorIcu = await Floor.create({
    floorNumber: 2, name: 'Second Floor - ICU', hospital: hospital._id,
    createdBy: adminUser._id, rooms: [], assignedNurses: [nurses[0]._id],
  });
  const floorWard = await Floor.create({
    floorNumber: 3, name: 'Third Floor - General Ward', hospital: hospital._id,
    createdBy: adminUser._id, rooms: [], assignedNurses: [nurses[1]._id],
  });
  hospital.floors = [floorEmergency._id, floorIcu._id, floorWard._id] as any;
  await hospital.save();
  console.log('✅ Created Floors');

  // Assign each nurse to a floor (round-robin) so the nurse floor-map widget is populated.
  const floorPool = [floorIcu._id, floorWard._id, floorEmergency._id];
  await Promise.all(
    nurses.map((n, i) => Nurse.findByIdAndUpdate(n._id, { $set: { assignedFloor: floorPool[i % floorPool.length] } }))
  );
  console.log('✅ Assigned nurses to floors');

  // -------------------------------------------------------------------------
  // Rooms + Beds
  // -------------------------------------------------------------------------
  const beds: any[] = [];

  const buildRooms = async (
    floor: any, count: number, prefix: number, type: RoomType, capacity: number, bedsPerRoom: number,
  ) => {
    for (let i = 1; i <= count; i++) {
      const roomNumber = `${prefix}${i.toString().padStart(2, '0')}`;
      const room = await Room.create({
        roomNumber,
        name: `${type} Room ${i}`,
        type,
        floor: floor._id,
        capacity,
        createdBy: adminUser._id,
        beds: [],
      });
      const roomBedIds: any[] = [];
      for (let b = 1; b <= bedsPerRoom; b++) {
        const bed = await Bed.create({
          bedNumber: `${roomNumber}-${b}`,
          room: room._id,
          status: BedStatus.AVAILABLE,
          createdBy: adminUser._id,
        });
        beds.push(bed);
        roomBedIds.push(bed._id);
      }
      room.beds = roomBedIds as any;
      await room.save();
      (floor.rooms as any).push(room._id);
    }
    await floor.save();
  };

  await buildRooms(floorIcu, CONFIG.icuRooms, 2, RoomType.ICU, 2, 2);
  await buildRooms(floorWard, CONFIG.wardRooms, 3, RoomType.GENERAL, 4, 4);
  await buildRooms(floorEmergency, CONFIG.emergencyRooms, 1, RoomType.EMERGENCY, 3, 3);

  console.log(`✅ Created Rooms (${CONFIG.icuRooms + CONFIG.wardRooms + CONFIG.emergencyRooms}) and Beds (${beds.length})`);

  // -------------------------------------------------------------------------
  // Patients + time-series vitals + alerts + predictions
  // -------------------------------------------------------------------------
  const STATUSES = [
    PatientStatus.CRITICAL, PatientStatus.MODERATE, PatientStatus.STABLE, PatientStatus.RECOVERING,
  ];

  const vitalsToInsert: any[] = [];
  const alertsToInsert: any[] = [];
  const predictionsToInsert: any[] = [];
  const bedUpdates: any[] = [];
  const doctorPatientMap = new Map<string, any[]>();
  const nursePatientMap = new Map<string, any[]>();

  let createdPatients = 0;
  let beddedPatients = 0;

  for (let p = 0; p < CONFIG.patients; p++) {
    const doctor = pick(doctors);
    const assignedNurses = pickSome(nurses, 2);
    if (assignedNurses.length === 0) assignedNurses.push(pick(nurses));

    const hasBed = p < beds.length; // first N patients are admitted to a bed
    const bed = hasBed ? beds[p] : null;
    const status = hasBed ? pick(STATUSES) : PatientStatus.DISCHARGED;
    const isCritical = status === PatientStatus.CRITICAL;

    const patientGender = pick([Gender.MALE, Gender.FEMALE, Gender.OTHER]);
    const patient = await Patient.create({
      firstName: pick(FIRST_NAMES),
      lastName: pick(LAST_NAMES),
      dateOfBirth: new Date(randInt(1940, 2005), randInt(0, 11), randInt(1, 28)),
      gender: patientGender,
      profilePicture: avatarForGender(patientGender),
      bloodType: pick(BLOOD_TYPES),
      address: `${randInt(100, 999)} Patient St`,
      city: 'Healthcare City',
      state: 'HC',
      zipCode: '12345',
      phoneNumber: `+1234${(580000 + p).toString()}`,
      emergencyContact: `${pick(FIRST_NAMES)} ${pick(LAST_NAMES)}`,
      emergencyContactPhone: `+1234${(590000 + p).toString()}`,
      assignedDoctor: doctor._id,
      assignedNurses: assignedNurses.map((n) => n._id),
      bed: bed ? bed._id : undefined,
      admissionDate: daysAgo(randInt(1, 20)),
      diagnosis: pick(DIAGNOSES),
      medicalHistory: pick(HISTORIES),
      allergies: pickSome(ALLERGY_POOL, 3),
      currentMedications: 'See chart',
      status,
    });
    createdPatients++;

    // map assignments
    const dKey = doctor._id.toString();
    doctorPatientMap.set(dKey, [...(doctorPatientMap.get(dKey) || []), patient._id]);
    for (const n of assignedNurses) {
      const nKey = n._id.toString();
      nursePatientMap.set(nKey, [...(nursePatientMap.get(nKey) || []), patient._id]);
    }

    if (!hasBed) continue; // unbedded/discharged patients have no live monitoring
    beddedPatients++;

    bedUpdates.push({
      updateOne: {
        filter: { _id: bed._id },
        update: { $set: { patient: patient._id, status: BedStatus.OCCUPIED } },
      },
    });

    // Baselines (worse for critical patients)
    const baseHr = isCritical ? randInt(110, 135) : randInt(65, 90);
    const baseSpo2 = isCritical ? randInt(85, 91) : randInt(95, 99);
    const baseSys = isCritical ? randInt(150, 175) : randInt(110, 130);
    const baseDia = isCritical ? randInt(90, 100) : randInt(70, 85);
    const baseTemp = isCritical ? randFloat(38.0, 39.5) : randFloat(36.5, 37.4);
    const baseResp = isCritical ? randInt(22, 28) : randInt(14, 18);

    const recorder = pick(assignedNurses);
    let lastVital: any = null;

    for (let v = 0; v < CONFIG.vitalsPerPatient; v++) {
      // timestamp goes from oldest -> newest (every 30 min ending ~now)
      const minutesAgo = (CONFIG.vitalsPerPatient - v) * 30;
      const hr = Math.max(30, baseHr + randInt(-8, 8));
      const spo2 = Math.min(100, Math.max(70, baseSpo2 + randInt(-3, 3)));
      const vital = {
        patient: patient._id,
        bed: bed._id,
        timestamp: new Date(Date.now() - minutesAgo * 60 * 1000),
        heartRate: hr,
        systolicBP: baseSys + randInt(-10, 10),
        diastolicBP: baseDia + randInt(-6, 6),
        temperature: Number((baseTemp + randFloat(-0.3, 0.3)).toFixed(1)),
        respiratoryRate: baseResp + randInt(-2, 2),
        spO2: spo2,
        recordedBy: recorder._id,
      };
      vitalsToInsert.push(vital);
      lastVital = { ...vital, _id: new mongoose.Types.ObjectId() };
    }

    // Alert for critical patients (based on their latest reading)
    if (isCritical) {
      alertsToInsert.push({
        patient: patient._id,
        type: AlertType.CRITICAL_VITAL_SIGN,
        severity: AlertSeverity.CRITICAL,
        message: `Critical: HR ${baseHr} bpm, SpO2 ${baseSpo2}%`,
        description: 'Patient showing signs of cardiac/respiratory distress',
        status: pick([AlertStatus.PENDING, AlertStatus.ACKNOWLEDGED, AlertStatus.ESCALATED]),
        triggeredBy: recorder._id,
        timestamp: new Date(Date.now() - randInt(0, 24 * 60) * 60 * 1000), // spread over last 24h
      });
    } else if (Math.random() < 0.25) {
      alertsToInsert.push({
        patient: patient._id,
        type: pick([AlertType.VITAL_SIGN_ANOMALY, AlertType.MEDICATION_DUE, AlertType.PREDICTION_WARNING]),
        severity: pick([AlertSeverity.LOW, AlertSeverity.MEDIUM, AlertSeverity.HIGH]),
        message: 'Routine monitoring alert',
        description: 'Automatically generated monitoring alert',
        status: pick([AlertStatus.PENDING, AlertStatus.RESOLVED]),
        triggeredBy: recorder._id,
        timestamp: new Date(Date.now() - randInt(0, 24 * 60) * 60 * 1000), // spread over last 24h
      });
    }

    // Predictions
    for (let k = 0; k < CONFIG.predictionsPerPatient; k++) {
      const type = pick(Object.values(PredictionType));
      // SpO2 forecasts stay recent so the deterioration-watchlist countdown ticks live;
      // other prediction types can be spread over the last few hours.
      const predTimestamp = type === PredictionType.SPO2_FORECAST
        ? new Date(Date.now() - randInt(0, 9) * 60 * 1000)
        : new Date(Date.now() - randInt(0, 6) * 60 * 60 * 1000);
      predictionsToInsert.push({
        patient: patient._id,
        timestamp: predTimestamp,
        type,
        modelType: pick(['LSTM', 'RANDOM_FOREST', 'ISOLATION_FOREST']),
        predictedValue: type === PredictionType.SPO2_FORECAST ? randFloat(82, 99) : randFloat(60, 130),
        confidence: randFloat(0.7, 0.99, 2),
        timeHorizon: pick([15, 30, 60]),
        inputData: { current_spo2: baseSpo2, heart_rate: baseHr, temperature: baseTemp },
        metadata: { model_version: '1.0', features_used: ['spo2_history', 'heart_rate', 'temperature'] },
      });
    }
  }

  // Bulk persist heavy collections
  if (bedUpdates.length) await Bed.bulkWrite(bedUpdates);
  if (vitalsToInsert.length) await VitalSigns.insertMany(vitalsToInsert);
  if (alertsToInsert.length) await Alert.insertMany(alertsToInsert);
  if (predictionsToInsert.length) await Prediction.insertMany(predictionsToInsert);

  // Update doctor / nurse patient arrays
  for (const [docId, patientIds] of doctorPatientMap) {
    await Doctor.findByIdAndUpdate(docId, { $set: { patients: patientIds } });
  }
  for (const [nurseId, patientIds] of nursePatientMap) {
    await Nurse.findByIdAndUpdate(nurseId, { $set: { patients: patientIds } });
  }

  console.log(`✅ Created ${createdPatients} Patients (${beddedPatients} admitted to beds)`);
  console.log(`✅ Created ${vitalsToInsert.length} Vital Signs`);
  console.log(`✅ Created ${alertsToInsert.length} Alerts`);
  console.log(`✅ Created ${predictionsToInsert.length} AI Predictions`);

  // -------------------------------------------------------------------------
  // Medical Protocols
  // -------------------------------------------------------------------------
  await MedicalProtocol.create({
    name: 'Cardiac Emergency Protocol',
    description: 'Standard protocol for cardiac emergencies',
    category: 'EMERGENCY',
    steps: [
      'Assess patient vitals', 'Administer oxygen', 'Start IV line',
      'Notify cardiologist', 'Prepare for emergency transfer',
    ],
    requiredEquipment: ['ECG machine', 'Oxygen tank', 'IV kit', 'Defibrillator'],
    estimatedDuration: 30,
    createdBy: doctors[0]._id,
    conditions: [
      { parameter: 'heartRate', operator: '>', value: 120 },
      { parameter: 'spO2', operator: '<', value: 90 },
    ],
    actions: [
      { type: 'ALERT', description: 'Notify emergency team', priority: 10 },
      { type: 'MEDICATION', description: 'Administer emergency medication', priority: 9 },
    ],
    isActive: true,
  });

  await MedicalProtocol.create({
    name: 'Respiratory Distress Protocol',
    description: 'Protocol for managing acute respiratory distress',
    category: 'EMERGENCY',
    steps: ['Position patient upright', 'High-flow oxygen', 'Nebulizer treatment', 'Notify pulmonologist'],
    requiredEquipment: ['Oxygen tank', 'Nebulizer', 'Pulse oximeter'],
    estimatedDuration: 20,
    createdBy: doctors[1]._id,
    conditions: [
      { parameter: 'spO2', operator: '<', value: 92 },
      { parameter: 'respiratoryRate', operator: '>', value: 24 },
    ],
    actions: [{ type: 'ALERT', description: 'Notify respiratory team', priority: 8 }],
    isActive: true,
  });
  console.log('✅ Created Medical Protocols');

  // -------------------------------------------------------------------------
  // Summary
  // -------------------------------------------------------------------------
  console.log('\n🎉 Database seeding completed successfully!');
  console.log('\n📊 Summary:');
  console.log(`  - Users: ${1 + doctors.length + nurses.length} (1 Admin, ${doctors.length} Doctors, ${nurses.length} Nurses)`);
  console.log('  - Hospital: 1');
  console.log('  - Floors: 3');
  console.log(`  - Rooms: ${CONFIG.icuRooms + CONFIG.wardRooms + CONFIG.emergencyRooms}`);
  console.log(`  - Beds: ${beds.length}`);
  console.log(`  - Patients: ${createdPatients}`);
  console.log(`  - Vital Signs: ${vitalsToInsert.length} records`);
  console.log(`  - Alerts: ${alertsToInsert.length}`);
  console.log('  - Medical Protocols: 2');
  console.log(`  - AI Predictions: ${predictionsToInsert.length}`);
  console.log('\n🔐 Login Credentials:');
  console.log('  Admin:  admin@hospital.com / password123');
  console.log('  Doctor: doctor@hospital.com / password123');
  console.log('  Nurse:  nurse@hospital.com / password123');
}

main()
  .catch((e) => {
    console.error('❌ Error seeding database:', e);
    process.exit(1);
  })
  .finally(async () => {
    await disconnectDatabase();
    process.exit(0);
  });
