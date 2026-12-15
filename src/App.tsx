import { useCallback, useEffect, useMemo, useState } from 'react';
import { signInWithPopup, signOut, onAuthStateChanged, User } from 'firebase/auth';
import { auth, googleProvider } from './firebase';
import {
  completeShiftInCloud,
  createShiftInCloud,
  deleteShiftInCloud,
  ensureUserProfileInCloud,
  loadLocalSettings,
  loadLocalShifts,
  resetDemoShiftsLocal,
  saveLocalSettings,
  saveLocalShifts,
  saveUserSettingsInCloud,
  seedOrMigrateShiftsToCloud,
  updateActiveShiftInCloud,
} from './services/shiftStore';
import { ScreenView, ShiftRecord, UserSettings } from './types';
import {
  calculateShiftPay,
  formatHours,
  formatRM,
  generateShiftId,
} from './utils/shiftMath';
import { BottomNavBar, TopAppBar } from './components/NavigationChrome';
import { DashboardScreen } from './components/DashboardScreen';
import { NewShiftScreen } from './components/NewShiftScreen';
import { ActiveShiftScreen } from './components/ActiveShiftScreen';
import { ManualCalcScreen } from './components/ManualCalcScreen';
import { ClaimSlipScreen } from './components/ClaimSlipScreen';
import { SettingsModal } from './components/SettingsModal';

export default function App() {
  const [screen, setScreen] = useState<ScreenView>('dashboard');
  const [previousScreen, setPreviousScreen] = useState<ScreenView>('dashboard');
  const [shifts, setShifts] = useState<ShiftRecord[]>(() => loadLocalShifts());
  const [settings, setSettings] = useState<UserSettings>(() =>
    loadLocalSettings()
  );
  const [selectedSlipId, setSelectedSlipId] = useState<string | null>(null);
  const [selectedMonth, setSelectedMonth] = useState<Date>(
    () => new Date(2026, 11, 1)
  );
  const [nowMs, setNowMs] = useState<number>(() => Date.now());
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const [user, setUser] = useState<User | null>(null);
  const [authBusy, setAuthBusy] = useState(false);

  const showToast = useCallback((msg: string) => {
    setToastMsg(msg);
  }, []);

  useEffect(() => {
    if (!toastMsg) return;
    const timer = window.setTimeout(() => setToastMsg(null), 2600);
    return () => window.clearTimeout(timer);
  }, [toastMsg]);

  // Auth listener & Firestore hydration
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      setUser(currentUser);
      if (currentUser && currentUser.emailVerified) {
        try {
          const localSettings = loadLocalSettings();
          const localShifts = loadLocalShifts();
          const cloudSettings = await ensureUserProfileInCloud(
            currentUser,
            localSettings
          );
          setSettings(cloudSettings);
          saveLocalSettings(cloudSettings);

          const cloudShifts = await seedOrMigrateShiftsToCloud(
            currentUser.uid,
            localShifts
          );
          setShifts(cloudShifts);
          saveLocalShifts(cloudShifts);
        } catch (error) {
          console.error('Failed to sync user data:', error);
        }
      }
    });
    return unsubscribe;
  }, []);

  const activeShift = useMemo(
    () => shifts.find((s) => s.status === 'active') || null,
    [shifts]
  );

  const completedShifts = useMemo(
    () =>
      shifts
        .filter((s) => s.status === 'completed')
        .sort((a, b) => b.startTimeMs - a.startTimeMs),
    [shifts]
  );

  const selectedSlip = useMemo(
    () =>
      completedShifts.find((s) => s.id === selectedSlipId) ||
      completedShifts[0] ||
      null,
    [completedShifts, selectedSlipId]
  );

  // Live 1s timer while an active shift is running
  useEffect(() => {
    if (!activeShift) return;
    setNowMs(Date.now());
    const id = window.setInterval(() => {
      setNowMs(Date.now());
    }, 1000);
    return () => window.clearInterval(id);
  }, [activeShift]);

  const navigateTo = useCallback(
    (target: ScreenView) => {
      setPreviousScreen(screen);
      setScreen(target);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [screen]
  );

  const handleBack = useCallback(() => {
    if (screen === 'claim-slip' && previousScreen === 'manual-calc') {
      setScreen('manual-calc');
      return;
    }
    setScreen('dashboard');
  }, [screen, previousScreen]);

  const persistLocal = useCallback((nextShifts: ShiftRecord[]) => {
    setShifts(nextShifts);
    saveLocalShifts(nextShifts);
  }, []);

  const handleClockIn = async (payload: {
    eventName: string;
    basePay: number;
    normalHoursLimit: number;
    otRate: number;
  }) => {
    const startMs = Date.now();
    const newShift: ShiftRecord = {
      id: generateShiftId(),
      ownerId: user?.uid || 'local',
      eventName: payload.eventName,
      status: 'active',
      mode: 'live',
      startTimeMs: startMs,
      endTimeMs: 0,
      basePay: payload.basePay,
      normalHoursLimit: payload.normalHoursLimit,
      otRate: payload.otRate,
      totalHours: 0,
      otHours: 0,
      otPay: 0,
      totalPay: payload.basePay,
      createdAtMs: startMs,
      updatedAtMs: startMs,
    };

    const nextShifts = [
      newShift,
      ...shifts.filter((s) => s.status !== 'active'),
    ];
    persistLocal(nextShifts);
    setNowMs(startMs);
    showToast('Syif dimulakan!');
    navigateTo('active-shift');

    if (user && user.emailVerified) {
      await createShiftInCloud(user.uid, newShift);
    }
  };

  const handleUpdateActiveStart = async (newStartMs: number) => {
    if (!activeShift) return;
    const updated: ShiftRecord = {
      ...activeShift,
      startTimeMs: newStartMs,
      updatedAtMs: Date.now(),
    };
    const nextShifts = shifts.map((s) =>
      s.id === activeShift.id ? updated : s
    );
    persistLocal(nextShifts);
    showToast('Waktu masuk dikemaskini.');

    if (user && user.emailVerified) {
      await updateActiveShiftInCloud(user.uid, updated);
    }
  };

  const handleClockOut = async () => {
    if (!activeShift) return;
    const endMs = Math.max(Date.now(), activeShift.startTimeMs + 1000);
    const calc = calculateShiftPay(
      activeShift.startTimeMs,
      endMs,
      activeShift.basePay,
      activeShift.normalHoursLimit,
      activeShift.otRate
    );

    const completed: ShiftRecord = {
      ...activeShift,
      status: 'completed',
      endTimeMs: endMs,
      totalHours: calc.totalHours,
      otHours: calc.otHours,
      otPay: calc.otPay,
      totalPay: calc.totalPay,
      updatedAtMs: endMs,
    };

    const nextShifts = shifts.map((s) =>
      s.id === activeShift.id ? completed : s
    );
    persistLocal(nextShifts);
    setSelectedSlipId(completed.id);
    setSelectedMonth(
      new Date(
        new Date(completed.startTimeMs).getFullYear(),
        new Date(completed.startTimeMs).getMonth(),
        1
      )
    );
    showToast(
      `Syif ditamatkan: ${formatRM(completed.totalPay)} (${formatHours(completed.otHours)} Jam OT)`
    );
    navigateTo('claim-slip');

    if (user && user.emailVerified) {
      await completeShiftInCloud(user.uid, completed);
    }
  };

  const handleDiscardActiveShift = async () => {
    if (!activeShift) return;
    const targetId = activeShift.id;
    const nextShifts = shifts.filter((s) => s.id !== targetId);
    persistLocal(nextShifts);
    showToast('Syif aktif dibatalkan.');
    navigateTo('dashboard');

    if (user && user.emailVerified) {
      await deleteShiftInCloud(user.uid, targetId);
    }
  };

  const handleManualGenerateSlip = async (payload: {
    eventName: string;
    startTimeMs: number;
    endTimeMs: number;
    basePay: number;
    normalHoursLimit: number;
    otRate: number;
  }) => {
    const calc = calculateShiftPay(
      payload.startTimeMs,
      payload.endTimeMs,
      payload.basePay,
      payload.normalHoursLimit,
      payload.otRate
    );
    const now = Date.now();
    const record: ShiftRecord = {
      id: generateShiftId(),
      ownerId: user?.uid || 'local',
      eventName: payload.eventName,
      status: 'completed',
      mode: 'manual',
      startTimeMs: payload.startTimeMs,
      endTimeMs: payload.endTimeMs,
      basePay: calc.basePay,
      normalHoursLimit: payload.normalHoursLimit,
      otRate: payload.otRate,
      totalHours: calc.totalHours,
      otHours: calc.otHours,
      otPay: calc.otPay,
      totalPay: calc.totalPay,
      createdAtMs: now,
      updatedAtMs: now,
    };

    const nextShifts = [record, ...shifts];
    persistLocal(nextShifts);
    setSelectedSlipId(record.id);
    setSelectedMonth(
      new Date(
        new Date(record.startTimeMs).getFullYear(),
        new Date(record.startTimeMs).getMonth(),
        1
      )
    );
    showToast(
      `Slip berjaya dijana: ${formatRM(record.totalPay)} (${formatHours(record.otHours)} Jam OT)`
    );
    navigateTo('claim-slip');

    if (user && user.emailVerified) {
      await createShiftInCloud(user.uid, record);
    }
  };

  const handleDeleteShift = async (shiftId: string) => {
    const nextShifts = shifts.filter((s) => s.id !== shiftId);
    persistLocal(nextShifts);
    if (selectedSlipId === shiftId) {
      setSelectedSlipId(null);
    }
    showToast('Rekod event dipadam.');

    if (user && user.emailVerified) {
      await deleteShiftInCloud(user.uid, shiftId);
    }
  };

  const handleSaveSettings = async (next: UserSettings) => {
    setSettings(next);
    saveLocalSettings(next);
    showToast('Tetapan disimpan.');

    if (user && user.emailVerified) {
      await saveUserSettingsInCloud(user, next);
    }
  };

  const handleSignInGoogle = async () => {
    setAuthBusy(true);
    try {
      await signInWithPopup(auth, googleProvider);
      showToast('Akaun Google berjaya disambung!');
    } catch (error) {
      console.error('Google Sign-In error:', error);
      showToast('Log masuk dibatalkan atau gagal.');
    } finally {
      setAuthBusy(false);
    }
  };

  const handleSignOut = async () => {
    setAuthBusy(true);
    try {
      await signOut(auth);
      showToast('Berjaya log keluar.');
    } finally {
      setAuthBusy(false);
    }
  };

  const handleResetDemoData = () => {
    const restored = resetDemoShiftsLocal();
    setShifts(restored);
    setSelectedMonth(new Date(2026, 11, 1));
    showToast('Data contoh Disember 2026 dipulihkan.');
  };

  const showBottomNav =
    screen === 'dashboard' ||
    screen === 'active-shift' ||
    screen === 'claim-slip';

  return (
    <div className="min-h-screen bg-surface text-on-surface flex flex-col">
      <TopAppBar
        screen={screen}
        hasActiveShift={Boolean(activeShift)}
        isSignedIn={Boolean(user)}
        onNavigate={navigateTo}
        onBack={handleBack}
        onOpenSettings={() => setSettingsOpen(true)}
      />

      <main className="flex-1 flex flex-col">
        {screen === 'dashboard' ? (
          <DashboardScreen
            shifts={shifts}
            activeShift={activeShift}
            nowMs={nowMs}
            selectedMonth={selectedMonth}
            onChangeMonth={(delta) =>
              setSelectedMonth(
                (prev) => new Date(prev.getFullYear(), prev.getMonth() + delta, 1)
              )
            }
            onStartLiveShift={() => navigateTo('new-shift')}
            onResumeActiveShift={() => navigateTo('active-shift')}
            onOpenManualCalc={() => navigateTo('manual-calc')}
            onSelectSlip={(shift) => {
              setSelectedSlipId(shift.id);
              navigateTo('claim-slip');
            }}
            onDeleteShift={handleDeleteShift}
          />
        ) : null}

        {screen === 'new-shift' ? (
          <NewShiftScreen
            defaultSettings={settings}
            onClockIn={handleClockIn}
          />
        ) : null}

        {screen === 'active-shift' ? (
          <ActiveShiftScreen
            activeShift={activeShift}
            nowMs={nowMs}
            onStartNewShift={() => navigateTo('new-shift')}
            onUpdateStartTime={handleUpdateActiveStart}
            onClockOut={handleClockOut}
            onDiscardActiveShift={handleDiscardActiveShift}
          />
        ) : null}

        {screen === 'manual-calc' ? (
          <ManualCalcScreen
            defaultSettings={settings}
            onGenerateSlip={handleManualGenerateSlip}
          />
        ) : null}

        {screen === 'claim-slip' ? (
          <ClaimSlipScreen
            slip={selectedSlip}
            allCompletedShifts={completedShifts}
            crewName={settings.crewName}
            onSelectSlip={(s) => setSelectedSlipId(s.id)}
            onBackHome={() => navigateTo('dashboard')}
            onOpenManualCalc={() => navigateTo('manual-calc')}
            onNotify={showToast}
          />
        ) : null}
      </main>

      {showBottomNav ? (
        <BottomNavBar screen={screen} onNavigate={navigateTo} />
      ) : null}

      {settingsOpen ? (
        <SettingsModal
          isOpen={settingsOpen}
          user={user}
          authBusy={authBusy}
          settings={settings}
          onClose={() => setSettingsOpen(false)}
          onSaveSettings={handleSaveSettings}
          onSignInGoogle={handleSignInGoogle}
          onSignOut={handleSignOut}
          onResetDemoData={handleResetDemoData}
        />
      ) : null}

      {/* Toast Feedback */}
      {toastMsg ? (
        <div
          role="status"
          aria-live="polite"
          className="fixed top-20 left-1/2 -translate-x-1/2 z-50 px-4 py-2.5 rounded-lg bg-inverse-surface text-inverse-on-surface text-xs font-semibold shadow-lg flex items-center gap-2 max-w-[90vw]"
        >
          <span className="material-symbols-outlined material-symbols-filled text-secondary-container text-[18px] shrink-0">
            check_circle
          </span>
          <span className="truncate">{toastMsg}</span>
        </div>
      ) : null}
    </div>
  );
}
