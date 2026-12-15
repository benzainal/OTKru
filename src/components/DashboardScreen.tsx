import React, { useMemo, useState } from 'react';
import { ShiftRecord } from '../types';
import {
  formatDurationHMS,
  formatHours,
  formatMalayDayMonth,
  formatMalayMonthYear,
  formatRM,
  round2,
} from '../utils/shiftMath';

interface DashboardScreenProps {
  shifts: ShiftRecord[];
  activeShift: ShiftRecord | null;
  nowMs: number;
  selectedMonth: Date;
  onChangeMonth: (delta: number) => void;
  onStartLiveShift: () => void;
  onResumeActiveShift: () => void;
  onOpenManualCalc: () => void;
  onSelectSlip: (shift: ShiftRecord) => void;
  onDeleteShift: (shiftId: string) => void;
}

export const DashboardScreen: React.FC<DashboardScreenProps> = ({
  shifts,
  activeShift,
  nowMs,
  selectedMonth,
  onChangeMonth,
  onStartLiveShift,
  onResumeActiveShift,
  onOpenManualCalc,
  onSelectSlip,
  onDeleteShift,
}) => {
  const [showAll, setShowAll] = useState(false);

  const completedShifts = useMemo(
    () =>
      shifts
        .filter((s) => s.status === 'completed')
        .sort((a, b) => b.startTimeMs - a.startTimeMs),
    [shifts]
  );

  const monthStats = useMemo(() => {
    const targetYear = selectedMonth.getFullYear();
    const targetMonth = selectedMonth.getMonth();

    const inMonth = completedShifts.filter((s) => {
      const d = new Date(s.startTimeMs);
      return d.getFullYear() === targetYear && d.getMonth() === targetMonth;
    });

    const totalEarnings = round2(
      inMonth.reduce((sum, item) => sum + item.totalPay, 0)
    );
    const totalOtHours = round2(
      inMonth.reduce((sum, item) => sum + item.otHours, 0)
    );

    return {
      count: inMonth.length,
      totalEarnings,
      totalOtHours,
    };
  }, [completedShifts, selectedMonth]);

  const visibleShifts = showAll ? completedShifts : completedShifts.slice(0, 4);

  const activeElapsedSec = activeShift
    ? Math.max(0, Math.floor((nowMs - activeShift.startTimeMs) / 1000))
    : 0;

  return (
    <div className="max-w-md md:max-w-3xl lg:max-w-5xl mx-auto px-4 pt-3 pb-28 md:pb-12">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column: Summary + Quick Actions */}
        <div className="lg:col-span-5 space-y-6">
          {/* Active Shift Resume Banner (shown only if a shift is live) */}
          {activeShift ? (
            <button
              type="button"
              onClick={onResumeActiveShift}
              className="w-full text-left bg-surface-container border border-primary/40 rounded-xl p-4 hover:bg-surface-container-high active:scale-[0.99] transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              <div className="flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-primary">
                    Syif Sedang Berjalan
                  </p>
                  <p className="text-sm font-semibold text-on-surface truncate mt-0.5">
                    {activeShift.eventName}
                  </p>
                </div>
                <div className="text-right shrink-0">
                  <p className="font-mono text-lg font-bold text-primary tabular-nums">
                    {formatDurationHMS(activeElapsedSec)}
                  </p>
                  <p className="text-xs text-on-surface-variant">
                    Lihat Syif
                  </p>
                </div>
              </div>
            </button>
          ) : null}

          {/* Kad Ringkasan Pendapatan */}
          <section aria-label="Ringkasan Pendapatan">
            <div className="bg-surface-container-low border border-outline-variant rounded-xl p-5">
              <div className="flex items-center justify-between gap-2">
                <p className="text-sm text-on-surface-variant">
                  Anggaran Pendapatan ({formatMalayMonthYear(selectedMonth)})
                </p>
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => onChangeMonth(-1)}
                    aria-label="Bulan Sebelumnya"
                    className="w-8 h-8 flex items-center justify-center rounded-lg text-on-surface-variant hover:bg-surface-container-high hover:text-on-surface transition-colors"
                  >
                    <span className="material-symbols-outlined text-[18px]">
                      chevron_left
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onChangeMonth(1)}
                    aria-label="Bulan Seterusnya"
                    className="w-8 h-8 flex items-center justify-center rounded-lg text-on-surface-variant hover:bg-surface-container-high hover:text-on-surface transition-colors"
                  >
                    <span className="material-symbols-outlined text-[18px]">
                      chevron_right
                    </span>
                  </button>
                </div>
              </div>

              <p className="text-[32px] leading-[40px] tracking-[-0.02em] font-bold text-on-surface tabular-nums mt-1.5">
                {formatRM(monthStats.totalEarnings)}
              </p>

              <div className="flex items-center gap-2 mt-2.5 text-xs font-semibold text-on-surface-variant tabular-nums">
                <span>{monthStats.count} Event</span>
                <span aria-hidden="true">·</span>
                <span>{formatHours(monthStats.totalOtHours)} Jam OT</span>
              </div>
            </div>
          </section>

          {/* Tindakan Pantas */}
          <section
            aria-label="Tindakan Pantas"
            className="grid grid-cols-1 sm:grid-cols-2 gap-3"
          >
            <button
              type="button"
              onClick={activeShift ? onResumeActiveShift : onStartLiveShift}
              className="w-full h-12 bg-primary-container hover:bg-primary text-on-primary-container rounded-lg flex items-center justify-center gap-2 text-sm font-semibold active:scale-95 transition-all duration-150 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              <span className="material-symbols-outlined text-[20px]">timer</span>
              <span>
                {activeShift ? 'Sambung Syif Live' : 'Mula Kerja Live'}
              </span>
            </button>

            <button
              type="button"
              onClick={onOpenManualCalc}
              className="w-full h-12 bg-surface-container-low border border-outline-variant text-on-surface rounded-lg flex items-center justify-center gap-2 text-sm font-semibold hover:bg-surface-container active:scale-95 transition-all duration-150 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              <span className="material-symbols-outlined text-[20px]">
                calculate
              </span>
              <span>Kira Manual</span>
            </button>
          </section>
        </div>

        {/* Right Column: Rekod Event Terkini */}
        <section
          aria-label="Rekod Event Terkini"
          className="lg:col-span-7 space-y-3"
        >
          <div className="flex items-center justify-between">
            <h2 className="text-[18px] leading-6 font-semibold text-on-surface">
              Rekod Event Terkini
            </h2>
            {completedShifts.length > 4 ? (
              <button
                type="button"
                onClick={() => setShowAll((prev) => !prev)}
                className="text-xs font-semibold text-primary hover:underline py-2 px-2.5 min-h-[40px] flex items-center whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded-lg"
              >
                {showAll
                  ? 'Tunjuk Ringkas'
                  : `Lihat Semua (${completedShifts.length})`}
              </button>
            ) : null}
          </div>

          {visibleShifts.length === 0 ? (
            <div className="bg-surface-container-low border border-outline-variant rounded-xl p-6 text-center space-y-2">
              <p className="text-sm font-semibold text-on-surface">
                Belum ada rekod event direkodkan
              </p>
              <p className="text-xs text-on-surface-variant">
                Mulakan syif kerja live atau guna Kira Manual untuk menjana slip tuntutan pertama anda.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {visibleShifts.map((shift) => (
                <div
                  key={shift.id}
                  className="bg-surface-container-low border border-outline-variant rounded-xl p-4 hover:bg-surface-container transition-colors duration-150"
                >
                  <div className="flex items-start justify-between gap-3">
                    <button
                      type="button"
                      onClick={() => onSelectSlip(shift)}
                      className="flex-1 text-left min-w-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded-lg"
                    >
                      <h3 className="text-sm font-semibold text-on-surface truncate">
                        {shift.eventName}
                      </h3>
                      <p className="text-xs text-on-surface-variant tabular-nums mt-1">
                        {formatMalayDayMonth(shift.startTimeMs)} ·{' '}
                        {formatHours(shift.totalHours)} Jam
                        {shift.otHours > 0
                          ? ` (${formatHours(shift.otHours)} Jam OT)`
                          : ''}
                      </p>
                    </button>

                    <div className="text-right space-y-1.5 shrink-0 flex flex-col items-end">
                      <button
                        type="button"
                        onClick={() => onSelectSlip(shift)}
                        className="text-sm font-semibold text-on-surface tabular-nums hover:text-primary transition-colors"
                      >
                        {formatRM(shift.totalPay)}
                      </button>
                      <div className="flex items-center gap-2">
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md bg-secondary-container text-on-secondary-container text-xs font-semibold whitespace-nowrap">
                          <span className="material-symbols-outlined text-[14px] material-symbols-filled">
                            check_circle
                          </span>
                          <span>Siap Direkod</span>
                        </span>
                        {showAll ? (
                          <button
                            type="button"
                            onClick={() => onDeleteShift(shift.id)}
                            aria-label={`Padam ${shift.eventName}`}
                            className="w-8 h-8 flex items-center justify-center rounded-lg text-on-surface-variant hover:text-error hover:bg-error-container/30 transition-colors"
                          >
                            <span className="material-symbols-outlined text-[18px]">
                              delete
                            </span>
                          </button>
                        ) : null}
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
};
