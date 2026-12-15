export type ScreenView =
  | 'dashboard'
  | 'new-shift'
  | 'active-shift'
  | 'manual-calc'
  | 'claim-slip';

export type ShiftStatus = 'active' | 'completed';
export type ShiftMode = 'live' | 'manual';

export const MAX_EVENT_NAME_LENGTH = 160;
export const MAX_CREW_NAME_LENGTH = 100;
export const VALID_ID_REGEX = /^[a-zA-Z0-9_-]+$/;

export interface ShiftRecord {
  id: string;
  ownerId: string;
  eventName: string;
  status: ShiftStatus;
  mode: ShiftMode;
  startTimeMs: number;
  endTimeMs: number;
  basePay: number;
  normalHoursLimit: number;
  otRate: number;
  totalHours: number;
  otHours: number;
  otPay: number;
  totalPay: number;
  createdAtMs: number;
  updatedAtMs: number;
}

export interface UserSettings {
  defaultBasePay: number;
  defaultNormalHours: number;
  defaultOtRate: number;
  crewName: string;
}

export interface ShiftCalculation {
  totalHours: number;
  normalHoursWorked: number;
  otHours: number;
  basePay: number;
  otPay: number;
  totalPay: number;
  isOvernight: boolean;
  isInOvertime: boolean;
}
