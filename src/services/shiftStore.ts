import { User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { DEFAULT_USER_SETTINGS, SEED_SHIFTS } from '../data/seedShifts';
import { db, handleFirestoreError, OperationType } from '../firebase';
import {
  MAX_CREW_NAME_LENGTH,
  MAX_EVENT_NAME_LENGTH,
  ShiftRecord,
  UserSettings,
  VALID_ID_REGEX,
} from '../types';

const LS_SHIFTS_KEY = 'otkru_shifts_v1';
const LS_SETTINGS_KEY = 'otkru_settings_v1';
const LS_SEEDED_KEY = 'otkru_seeded_v1';

export function loadLocalSettings(): UserSettings {
  try {
    const raw = localStorage.getItem(LS_SETTINGS_KEY);
    if (!raw) return DEFAULT_USER_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<UserSettings>;
    return {
      defaultBasePay:
        typeof parsed.defaultBasePay === 'number' && parsed.defaultBasePay >= 0
          ? parsed.defaultBasePay
          : DEFAULT_USER_SETTINGS.defaultBasePay,
      defaultNormalHours:
        typeof parsed.defaultNormalHours === 'number' &&
        parsed.defaultNormalHours >= 1 &&
        parsed.defaultNormalHours <= 24
          ? parsed.defaultNormalHours
          : DEFAULT_USER_SETTINGS.defaultNormalHours,
      defaultOtRate:
        typeof parsed.defaultOtRate === 'number' && parsed.defaultOtRate >= 0
          ? parsed.defaultOtRate
          : DEFAULT_USER_SETTINGS.defaultOtRate,
      crewName:
        typeof parsed.crewName === 'string'
          ? parsed.crewName.slice(0, MAX_CREW_NAME_LENGTH)
          : '',
    };
  } catch {
    return DEFAULT_USER_SETTINGS;
  }
}

export function saveLocalSettings(settings: UserSettings): void {
  try {
    localStorage.setItem(LS_SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadLocalShifts(): ShiftRecord[] {
  try {
    const seeded = localStorage.getItem(LS_SEEDED_KEY);
    const raw = localStorage.getItem(LS_SHIFTS_KEY);
    if (!seeded && !raw) {
      localStorage.setItem(LS_SEEDED_KEY, '1');
      localStorage.setItem(LS_SHIFTS_KEY, JSON.stringify(SEED_SHIFTS));
      return [...SEED_SHIFTS];
    }
    if (!raw) return [];
    const parsed = JSON.parse(raw) as ShiftRecord[];
    return Array.isArray(parsed)
      ? parsed.sort((a, b) => b.startTimeMs - a.startTimeMs)
      : [];
  } catch {
    return [...SEED_SHIFTS];
  }
}

export function saveLocalShifts(shifts: ShiftRecord[]): void {
  try {
    localStorage.setItem(LS_SEEDED_KEY, '1');
    localStorage.setItem(LS_SHIFTS_KEY, JSON.stringify(shifts));
  } catch {
    // Ignore storage quota errors
  }
}

export function resetDemoShiftsLocal(): ShiftRecord[] {
  localStorage.setItem(LS_SEEDED_KEY, '1');
  localStorage.setItem(LS_SHIFTS_KEY, JSON.stringify(SEED_SHIFTS));
  return [...SEED_SHIFTS];
}

function sanitizeShiftPayload(shift: ShiftRecord, uid: string) {
  const safeId = VALID_ID_REGEX.test(shift.id)
    ? shift.id.slice(0, 128)
    : `shift_${Date.now()}`;
  const safeEventName =
    shift.eventName.trim().slice(0, MAX_EVENT_NAME_LENGTH) || 'Event Tanpa Nama';

  const basePay = Math.max(0, Math.min(100000, Number(shift.basePay) || 0));
  const normalHoursLimit = Math.max(
    1,
    Math.min(24, Number(shift.normalHoursLimit) || 8)
  );
  const otRate = Math.max(0, Math.min(10000, Number(shift.otRate) || 0));
  const totalHours = Math.max(0, Math.min(744, Number(shift.totalHours) || 0));
  const otHours = Math.max(0, Math.min(744, Number(shift.otHours) || 0));
  const otPay = Math.max(0, Math.min(1000000, Number(shift.otPay) || 0));
  const totalPay = Math.max(0, Math.min(1000000, Number(shift.totalPay) || 0));
  const startTimeMs = Math.max(1, Number(shift.startTimeMs) || Date.now());
  const endTimeMs =
    shift.status === 'active'
      ? 0
      : Math.max(startTimeMs + 1000, Number(shift.endTimeMs) || startTimeMs + 60000);

  return {
    id: safeId,
    ownerId: uid,
    eventName: safeEventName,
    status: shift.status,
    mode: shift.mode,
    startTimeMs,
    endTimeMs,
    basePay,
    normalHoursLimit,
    otRate,
    totalHours,
    otHours,
    otPay,
    totalPay,
  };
}

export async function ensureUserProfileInCloud(
  user: User,
  fallbackSettings: UserSettings
): Promise<UserSettings> {
  const uid = user.uid;
  const userPath = `users/${uid}`;
  const ref = doc(db, 'users', uid);

  try {
    const snap = await getDoc(ref);
    if (snap.exists()) {
      const data = snap.data();
      return {
        defaultBasePay:
          typeof data.defaultBasePay === 'number'
            ? data.defaultBasePay
            : fallbackSettings.defaultBasePay,
        defaultNormalHours:
          typeof data.defaultNormalHours === 'number'
            ? data.defaultNormalHours
            : fallbackSettings.defaultNormalHours,
        defaultOtRate:
          typeof data.defaultOtRate === 'number'
            ? data.defaultOtRate
            : fallbackSettings.defaultOtRate,
        crewName:
          typeof data.crewName === 'string'
            ? data.crewName
            : fallbackSettings.crewName,
      };
    }

    const payload = {
      uid,
      displayName: (user.displayName || 'Kru OTKru').slice(0, 120),
      email: (user.email || '').slice(0, 200),
      defaultBasePay: Math.max(0, Math.min(100000, fallbackSettings.defaultBasePay)),
      defaultNormalHours: Math.max(1, Math.min(24, fallbackSettings.defaultNormalHours)),
      defaultOtRate: Math.max(0, Math.min(10000, fallbackSettings.defaultOtRate)),
      crewName: (fallbackSettings.crewName || user.displayName || '').slice(
        0,
        MAX_CREW_NAME_LENGTH
      ),
      updatedAt: serverTimestamp(),
    };
    await setDoc(ref, payload);
    return {
      defaultBasePay: payload.defaultBasePay,
      defaultNormalHours: payload.defaultNormalHours,
      defaultOtRate: payload.defaultOtRate,
      crewName: payload.crewName,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, userPath);
  }
}

export async function saveUserSettingsInCloud(
  user: User,
  settings: UserSettings
): Promise<void> {
  const uid = user.uid;
  const userPath = `users/${uid}`;
  const ref = doc(db, 'users', uid);
  try {
    await updateDoc(ref, {
      displayName: (user.displayName || 'Kru OTKru').slice(0, 120),
      email: (user.email || '').slice(0, 200),
      defaultBasePay: Math.max(0, Math.min(100000, Number(settings.defaultBasePay) || 0)),
      defaultNormalHours: Math.max(
        1,
        Math.min(24, Number(settings.defaultNormalHours) || 8)
      ),
      defaultOtRate: Math.max(0, Math.min(10000, Number(settings.defaultOtRate) || 0)),
      crewName: settings.crewName.trim().slice(0, MAX_CREW_NAME_LENGTH),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, userPath);
  }
}

export async function fetchShiftsFromCloud(uid: string): Promise<ShiftRecord[]> {
  const shiftsPath = `users/${uid}/shifts`;
  try {
    const q = query(
      collection(db, shiftsPath),
      where('ownerId', '==', uid),
      limit(100)
    );
    const snap = await getDocs(q);
    const records: ShiftRecord[] = snap.docs.map((d) => {
      const data = d.data();
      const createdAtMs =
        data.createdAt instanceof Timestamp
          ? data.createdAt.toMillis()
          : Number(data.startTimeMs) || Date.now();
      const updatedAtMs =
        data.updatedAt instanceof Timestamp
          ? data.updatedAt.toMillis()
          : createdAtMs;
      return {
        id: String(data.id || d.id),
        ownerId: String(data.ownerId || uid),
        eventName: String(data.eventName || ''),
        status: data.status === 'active' ? 'active' : 'completed',
        mode: data.mode === 'manual' ? 'manual' : 'live',
        startTimeMs: Number(data.startTimeMs) || Date.now(),
        endTimeMs: Number(data.endTimeMs) || 0,
        basePay: Number(data.basePay) || 0,
        normalHoursLimit: Number(data.normalHoursLimit) || 8,
        otRate: Number(data.otRate) || 0,
        totalHours: Number(data.totalHours) || 0,
        otHours: Number(data.otHours) || 0,
        otPay: Number(data.otPay) || 0,
        totalPay: Number(data.totalPay) || 0,
        createdAtMs,
        updatedAtMs,
      };
    });
    return records.sort((a, b) => b.startTimeMs - a.startTimeMs);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, shiftsPath);
  }
}

export async function seedOrMigrateShiftsToCloud(
  uid: string,
  localShifts: ShiftRecord[]
): Promise<ShiftRecord[]> {
  const shiftsPath = `users/${uid}/shifts`;
  const existing = await fetchShiftsFromCloud(uid);
  if (existing.length > 0) {
    return existing;
  }

  const migrationKey = `otkru_cloud_migrated_${uid}`;
  if (localStorage.getItem(migrationKey)) {
    return existing;
  }

  const toUpload = localShifts.slice(0, 10);
  if (toUpload.length === 0) {
    localStorage.setItem(migrationKey, '1');
    return [];
  }

  try {
    const batch = writeBatch(db);
    const uploaded: ShiftRecord[] = [];
    for (const item of toUpload) {
      const sanitized = sanitizeShiftPayload(item, uid);
      const docRef = doc(db, shiftsPath, sanitized.id);
      batch.set(docRef, {
        ...sanitized,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      uploaded.push({
        ...sanitized,
        createdAtMs: item.createdAtMs || Date.now(),
        updatedAtMs: Date.now(),
      });
    }
    await batch.commit();
    localStorage.setItem(migrationKey, '1');
    return uploaded.sort((a, b) => b.startTimeMs - a.startTimeMs);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, shiftsPath);
  }
}

export async function createShiftInCloud(
  uid: string,
  shift: ShiftRecord
): Promise<void> {
  const sanitized = sanitizeShiftPayload(shift, uid);
  const path = `users/${uid}/shifts/${sanitized.id}`;
  try {
    await setDoc(doc(db, 'users', uid, 'shifts', sanitized.id), {
      ...sanitized,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateActiveShiftInCloud(
  uid: string,
  shift: ShiftRecord
): Promise<void> {
  const sanitized = sanitizeShiftPayload(shift, uid);
  const path = `users/${uid}/shifts/${sanitized.id}`;
  try {
    await updateDoc(doc(db, 'users', uid, 'shifts', sanitized.id), {
      eventName: sanitized.eventName,
      startTimeMs: sanitized.startTimeMs,
      basePay: sanitized.basePay,
      normalHoursLimit: sanitized.normalHoursLimit,
      otRate: sanitized.otRate,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function completeShiftInCloud(
  uid: string,
  shift: ShiftRecord
): Promise<void> {
  const sanitized = sanitizeShiftPayload(shift, uid);
  const path = `users/${uid}/shifts/${sanitized.id}`;
  try {
    await updateDoc(doc(db, 'users', uid, 'shifts', sanitized.id), {
      status: 'completed',
      endTimeMs: sanitized.endTimeMs,
      totalHours: sanitized.totalHours,
      otHours: sanitized.otHours,
      otPay: sanitized.otPay,
      totalPay: sanitized.totalPay,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteShiftInCloud(
  uid: string,
  shiftId: string
): Promise<void> {
  const path = `users/${uid}/shifts/${shiftId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'shifts', shiftId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
