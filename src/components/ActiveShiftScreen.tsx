import React, { useState } from 'react';
import { ShiftRecord } from '../types';
import {
  calculateShiftPay,
  formatDurationHMS,
  formatHours,
  formatMalayShortDateTime,
  formatRM,
  fromDateTimeLocalValue,
  toDateTimeLocalValue,
} from '../utils/shiftMath';

interface ActiveShiftScreenProps {
  activeShift: ShiftRecord | null;
  nowMs: number;
  onStartNewShift: () => void;
  onUpdateStartTime: (newStartMs: number) => void;
  onClockOut: () => void;
  onDiscardActiveShift: () => void;
}

export const ActiveShiftScreen: React.FC<ActiveShiftScreenProps> = ({
  activeShift,
  nowMs,
  onStartNewShift,
  onUpdateStartTime,
  onClockOut,
  onDiscardActiveShift,
}) => {
  const [editingStart, setEditingStart] = useState(false);
  const [startInput, setStartInput] = useState('');

  if (!activeShift) {
    return (
      <div className="flex-1 w-full max-w-md md:max-w-xl mx-auto px-4 pt-12 pb-28 flex flex-col items-center justify-center">
        <div className="w-full bg-surface-container border border-outline-variant rounded-xl p-6 text-center space-y-4">
          <div className="w-14 h-14 rounded-full bg-surface-container-high flex items-center justify-center mx-auto text-primary">
            <span className="material-symbols-outlined text-[28px]">timer</span>
          </div>
          <div className="space-y-1.5">
            <h2 className="text-lg font-bold text-on-surface">
              Tiada Syif Sedang Berjalan
            </h2>
            <p className="text-sm text-on-surface-variant">
              Mulakan syif kerja live untuk menjejak masa bekerja dan anggaran bayaran OT secara langsung.
            </p>
          </div>
          <button
            type="button"
            onClick={onStartNewShift}
            className="w-full h-12 rounded-lg bg-primary-container hover:bg-primary text-on-primary-container text-sm font-semibold flex items-center justify-center gap-2 active:scale-95 transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            <span className="material-symbols-outlined text-[20px]">play_arrow</span>
            <span>Mula Syif Baru</span>
          </button>
        </div>
      </div>
    );
  }

  const effectiveNow = Math.max(nowMs, activeShift.startTimeMs);
  const elapsedSeconds = Math.floor(
    (effectiveNow - activeShift.startTimeMs) / 1000
  );
  const calc = calculateShiftPay(
    activeShift.startTimeMs,
    effectiveNow,
    activeShift.basePay,
    activeShift.normalHoursLimit,
    activeShift.otRate
  );

  const openStartEditor = () => {
    setStartInput(toDateTimeLocalValue(activeShift.startTimeMs));
    setEditingStart(true);
  };

  const handleSaveStartTime = () => {
    const parsed = fromDateTimeLocalValue(startInput);
    if (parsed && parsed < Date.now() + 60000) {
      onUpdateStartTime(parsed);
    }
    setEditingStart(false);
  };

  return (
    <div className="flex-1 w-full max-w-md md:max-w-xl mx-auto px-4 pt-6 pb-28 md:pb-12 flex flex-col justify-between gap-6">
      {/* Event Header & Status */}
      <section className="flex flex-col items-center text-center gap-2 pt-2">
        <div
          className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-lg border text-xs font-semibold ${
            calc.isInOvertime
              ? 'bg-tertiary-container/20 text-tertiary border-tertiary/30'
              : 'bg-primary-container/20 text-primary border-primary/30'
          }`}
        >
          <span className="material-symbols-outlined text-[16px]">
            {calc.isInOvertime ? 'timelapse' : 'schedule'}
          </span>
          <span>
            {calc.isInOvertime ? 'Dalam Tempoh OT' : 'Dalam Syif Biasa'}
          </span>
        </div>
        <h2 className="text-[24px] leading-8 font-bold tracking-[-0.015em] text-on-surface mt-1 text-balance">
          {activeShift.eventName}
        </h2>
      </section>

      {/* Center Live Digital Timer */}
      <section className="flex flex-col items-center justify-center py-4">
        <div className="w-full py-8 px-4 rounded-xl bg-surface-container flex flex-col items-center justify-center border border-outline-variant">
          <span className="text-[11px] leading-[14px] font-medium tracking-[0.02em] text-on-surface-variant mb-2">
            Tempoh Masa Bekerja
          </span>
          <div
            className="font-mono text-[36px] leading-[44px] font-bold tracking-tight text-primary tabular-nums"
            aria-live="off"
          >
            {formatDurationHMS(elapsedSeconds)}
          </div>
        </div>
      </section>

      {/* Shift Info Summary Card */}
      <section className="bg-surface-container border border-outline-variant rounded-xl p-4 flex flex-col divide-y divide-outline-variant">
        <div className="py-3 first:pt-1 space-y-2">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 text-on-surface-variant">
              <span className="material-symbols-outlined text-[20px]">
                schedule
              </span>
              <span className="text-sm">Waktu Masuk</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-sm font-semibold text-on-surface tabular-nums">
                {formatMalayShortDateTime(activeShift.startTimeMs)}
              </span>
              <button
                type="button"
                onClick={openStartEditor}
                aria-label="Ubah Waktu Masuk"
                className="text-xs font-semibold text-primary hover:underline px-1.5 py-1 rounded"
              >
                Ubah
              </button>
            </div>
          </div>

          {editingStart ? (
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 pt-1">
              <input
                type="datetime-local"
                value={startInput}
                onChange={(e) => setStartInput(e.target.value)}
                className="flex-1 h-10 px-3 bg-surface-container-lowest border border-outline-variant rounded-lg text-xs text-on-surface tabular-nums focus:outline-none focus:border-primary-container"
              />
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleSaveStartTime}
                  className="h-10 px-3 rounded-lg bg-primary-container text-on-primary-container text-xs font-semibold"
                >
                  Simpan
                </button>
                <button
                  type="button"
                  onClick={() => setEditingStart(false)}
                  className="h-10 px-3 rounded-lg bg-surface-container-high text-on-surface-variant text-xs font-semibold"
                >
                  Batal
                </button>
              </div>
            </div>
          ) : null}
        </div>

        <div className="flex items-center justify-between gap-3 py-3">
          <div className="flex items-center gap-2.5 text-on-surface-variant">
            <span className="material-symbols-outlined text-[20px]">
              timelapse
            </span>
            <span className="text-sm">Status</span>
          </div>
          <span className="text-sm font-semibold text-on-surface tabular-nums text-right">
            {calc.isInOvertime
              ? `${formatHours(activeShift.normalHoursLimit)} Jam Biasa + ${formatHours(calc.otHours)} Jam OT`
              : `${formatHours(calc.totalHours)} / ${formatHours(activeShift.normalHoursLimit)} Jam Biasa`}
          </span>
        </div>

        <div className="flex items-center justify-between gap-3 py-3 last:pb-1">
          <div className="flex items-center gap-2.5 text-on-surface-variant">
            <span className="material-symbols-outlined text-[20px]">
              payments
            </span>
            <span className="text-sm">Anggaran Semasa</span>
          </div>
          <span className="text-[20px] leading-7 font-bold text-primary tabular-nums">
            {formatRM(calc.totalPay)}
          </span>
        </div>
      </section>

      {/* Primary Full-Width Action Button */}
      <section className="pt-2 space-y-2.5">
        <button
          type="button"
          onClick={onClockOut}
          className="w-full h-12 rounded-lg bg-primary-container hover:bg-primary text-on-primary-container text-sm font-semibold flex items-center justify-center gap-2 active:scale-95 transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
        >
          <span className="material-symbols-outlined text-[20px]">
            stop_circle
          </span>
          <span>Tamat Kerja (Clock-Out)</span>
        </button>

        <button
          type="button"
          onClick={onDiscardActiveShift}
          className="w-full h-10 rounded-lg text-xs font-medium text-on-surface-variant hover:text-error hover:bg-error-container/20 transition-colors"
        >
          Batalkan Syif Ini
        </button>
      </section>
    </div>
  );
};
