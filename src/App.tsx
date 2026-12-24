import { useEffect, useRef, useState } from 'react';
import { onAuthStateChanged, signOut, type User } from 'firebase/auth';
import {
  BookOpen,
  CalendarDays,
  CreditCard,
  Eye,
  FileSpreadsheet,
  GraduationCap,
  LayoutDashboard,
  LogOut,
  Menu,
  Plus,
  Settings,
  ShieldCheck,
  Users,
  X,
} from 'lucide-react';
import { ErrorBoundary } from './components/ErrorBoundary';
import { LoginView } from './components/LoginView';
import { OverviewDashboard } from './components/OverviewDashboard';
import { StudentsDirectoryView } from './components/StudentsDirectoryView';
import { PaymentsLedgerView } from './components/PaymentsLedgerView';
import { ReportsView } from './components/ReportsView';
import { SecretaryPortalView } from './components/SecretaryPortalView';
import { BursarsAndSettingsView } from './components/BursarsAndSettingsView';
import { StudentModal } from './components/StudentModal';
import { PaymentModal } from './components/PaymentModal';
import { ReceiptModal } from './components/ReceiptModal';
import { StudentDetailDrawer } from './components/StudentDetailDrawer';
import { auth } from './lib/firebase';
import {
  DEFAULT_SCHOOL_SETTINGS,
  deleteStudentRecord,
  ensureSchoolSettings,
  ensureUserProfile,
  loadIllustrativeSampleData,
  subscribeBursars,
  subscribePayments,
  subscribeSchoolSettings,
  subscribeStudents,
  subscribeUsers,
  voidPaymentAdmin,
} from './lib/firestoreService';
import {
  type BursarAccount,
  type Payment,
  SCHOOL_IDENTITY,
  type SchoolSettings,
  SectionId,
  SECTIONS,
  type Student,
  UserRole,
  type UserProfile,
} from './types/school';

type NavView =
  | 'overview'
  | 'secretary'
  | SectionId
  | 'students'
  | 'payments'
  | 'reports'
  | 'bursars'
  | 'settings';

function SchoolApp() {
  const [authReady, setAuthReady] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [fbUser, setFbUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [profileLoading, setProfileLoading] = useState(false);
  const [sessionUnlocked, setSessionUnlocked] = useState(false);
  const explicitLoginRef = useRef(false);
  const [showLoginPortal, setShowLoginPortal] = useState(() =>
    typeof window !== 'undefined' &&
    /^#\/?(login(\/|$)|home$|about$|staff$|news$|donation$|contact$)/i.test(window.location.hash)
  );

  const [settings, setSettings] = useState<SchoolSettings>({
    ...DEFAULT_SCHOOL_SETTINGS,
    updatedByUid: '',
  });
  const [students, setStudents] = useState<Student[]>([]);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [bursars, setBursars] = useState<BursarAccount[]>([]);
  const [users, setUsers] = useState<UserProfile[]>([]);

  const [activeView, setActiveView] = useState<NavView>('overview');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [emblemError, setEmblemError] = useState(false);

  const [studentListFilter, setStudentListFilter] = useState<{
    section: SectionId | 'all';
    status: 'all' | 'paid' | 'partial' | 'unpaid';
  }>({ section: 'all', status: 'all' });

  const [studentModalState, setStudentModalState] = useState<{
    open: boolean;
    defaultSection?: SectionId;
    editing?: Student;
  }>({ open: false });

  const [paymentModalState, setPaymentModalState] = useState<{
    open: boolean;
    studentId?: string;
    section?: SectionId;
  }>({ open: false });

  const [activeReceipt, setActiveReceipt] = useState<Payment | null>(null);
  const [selectedStudentId, setSelectedStudentId] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  function showToast(msg: string) {
    setToast(msg);
    window.setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev));
    }, 3500);
  }

  useEffect(() => {
    const syncLoginHash = () => {
      setShowLoginPortal(
        /^#\/?(login(\/|$)|home$|about$|staff$|news$|donation$|contact$)/i.test(window.location.hash)
      );
    };
    window.addEventListener('hashchange', syncLoginHash);
    return () => window.removeEventListener('hashchange', syncLoginHash);
  }, []);

  useEffect(() => {
    const rawLearner = localStorage.getItem('mua_learner_session');
    if (rawLearner) {
      try {
        const learner = JSON.parse(rawLearner);
        explicitLoginRef.current = true;
        setSessionUnlocked(true);
        setFbUser({
          uid: `learner-${learner.username}`,
          email: learner.email,
          displayName: learner.displayName,
          emailVerified: true,
          isAnonymous: false,
        } as unknown as User);
        setProfile({
          uid: `learner-${learner.username}`,
          email: learner.email,
          displayName: learner.displayName,
          username: learner.username,
          role: learner.role,
          assignedSection: learner.assignedSection,
          status: 'active',
        });
        if (learner.role === UserRole.ADMIN) {
          ensureSchoolSettings(`learner-${learner.username}`).catch(() => {});
          setActiveView('overview');
        } else if (learner.role === UserRole.SECRETARY) {
          setActiveView('secretary');
        } else {
          setActiveView(learner.assignedSection as SectionId);
        }
        setAuthReady(true);
        return () => {};
      } catch (err) {
        console.error('Learner session parse error:', err);
        localStorage.removeItem('mua_learner_session');
      }
    }

    let settled = false;
    const safetyTimer = window.setTimeout(() => {
      if (!settled) {
        setAuthReady(true);
      }
    }, 6000);

    const unsub = onAuthStateChanged(
      auth,
      async (user) => {
        settled = true;
        window.clearTimeout(safetyTimer);
        setAuthError(null);

        if (!user) {
          explicitLoginRef.current = false;
          setSessionUnlocked(false);
          setFbUser(null);
          setProfile(null);
          setStudents([]);
          setPayments([]);
          setBursars([]);
          setUsers([]);
          setAuthReady(true);
          return;
        }

        // Never jump straight into the dashboard from a previous cached session.
        // Require the admin or officer to explicitly sign in on this visit.
        if (!explicitLoginRef.current) {
          setSessionUnlocked(false);
          setFbUser(null);
          setProfile(null);
          setStudents([]);
          setPayments([]);
          setBursars([]);
          setUsers([]);
          try {
            await signOut(auth);
          } catch (err) {
            console.error('Failed to clear previous session:', err);
          } finally {
            setAuthReady(true);
          }
          return;
        }

        setFbUser(user);
        setProfileLoading(true);
        try {
          const userProfile = await ensureUserProfile(user);
          setProfile(userProfile);
          setSessionUnlocked(true);
          if (userProfile.role === UserRole.ADMIN) {
            await ensureSchoolSettings(user.uid);
            setActiveView('overview');
          } else if (userProfile.role === UserRole.SECRETARY && userProfile.status === 'active') {
            setActiveView('secretary');
          } else if (userProfile.role === UserRole.BURSAR && userProfile.status === 'active') {
            if (
              userProfile.assignedSection === SectionId.WESTERN ||
              userProfile.assignedSection === SectionId.HADDA_FRI_SUN ||
              userProfile.assignedSection === SectionId.HADDA_SAT_WED
            ) {
              setActiveView(userProfile.assignedSection);
            }
          }
          // Close the login portal when a user freshly completes sign-in
          if (/^#\/?login(\/|$)/i.test(window.location.hash)) {
            window.location.hash = '';
            setShowLoginPortal(false);
          }
        } catch (err) {
          console.error('Failed to load user profile:', err);
          explicitLoginRef.current = false;
          setSessionUnlocked(false);
          if (!user.emailVerified) {
            setAuthError(
              `Signed in as ${user.email || 'this account'}, but its email is not verified in Firebase Authentication. Verify the email address or sign in with Google so database security rules can grant access.`
            );
          } else {
            setAuthError('Unable to load your staff profile. Please try signing in again.');
          }
          setProfile(null);
        } finally {
          setProfileLoading(false);
          setAuthReady(true);
        }
      },
      (err) => {
        settled = true;
        window.clearTimeout(safetyTimer);
        explicitLoginRef.current = false;
        setSessionUnlocked(false);
        console.error('Auth state error:', err);
        setAuthError('Authentication service could not be reached. Please sign in again.');
        setAuthReady(true);
      }
    );
    return () => {
      window.clearTimeout(safetyTimer);
      unsub();
    };
  }, []);

  const isAdmin = profile?.role === UserRole.ADMIN && profile?.status === 'active';
  const isSecretary = profile?.role === UserRole.SECRETARY && profile?.status === 'active';
  const isBursar = profile?.role === UserRole.BURSAR && profile?.status === 'active';
  const lockedSection: SectionId | undefined =
    isBursar &&
    profile?.assignedSection &&
    profile.assignedSection !== 'all' &&
    profile.assignedSection !== 'none'
      ? profile.assignedSection
      : undefined;

  useEffect(() => {
    if (!authReady || !fbUser || !profile) return;
    if (profile.status !== 'active' || profile.role === UserRole.PENDING) return;

    const unsubs: Array<() => void> = [];
    unsubs.push(subscribeSchoolSettings(setSettings));
    unsubs.push(subscribeStudents(profile.role, profile.assignedSection, setStudents));
    unsubs.push(subscribePayments(profile.role, profile.assignedSection, setPayments));

    if (profile.role === UserRole.ADMIN) {
      unsubs.push(subscribeBursars(setBursars));
      unsubs.push(subscribeUsers(setUsers));
    }

    return () => {
      for (const u of unsubs) u();
    };
  }, [authReady, fbUser?.uid, profile?.role, profile?.assignedSection, profile?.status]);

  if (!authReady || profileLoading) {
    return (
      <div className="min-h-screen bg-[#F4F7FB] flex items-center justify-center p-6">
        <div className="text-center">
          <div className="w-9 h-9 mx-auto border-2 border-[#DCEAF7] border-t-[#0B2545] rounded-full animate-spin" />
          <p className="mt-4 text-sm font-medium text-[#4C627C]">
            Loading Markaz Uthman Bin Affan Al-Islami...
          </p>
        </div>
      </div>
    );
  }

  if (!fbUser || !profile || !sessionUnlocked) {
    return (
      <>
        {authError && (
          <div className="bg-[#FEF2F2] border-b border-[#FECACA] px-4 py-2.5 text-center text-xs font-medium text-[#B91C1C]">
            {authError}
          </div>
        )}
        <LoginView
          onLoginStart={() => {
            explicitLoginRef.current = true;
          }}
          onLoginCancel={() => {
            explicitLoginRef.current = false;
          }}
        />
      </>
    );
  }

  if (showLoginPortal) {
    return (
      <LoginView
        currentProfile={profile}
        onReturnToDashboard={() => {
          window.location.hash = '';
          setShowLoginPortal(false);
        }}
        onLoginStart={() => {
          explicitLoginRef.current = true;
        }}
        onLoginCancel={() => {
          // Keep current authenticated session active if switching sign-in was cancelled
        }}
      />
    );
  }

  if (
    profile.role === UserRole.PENDING ||
    profile.status !== 'active' ||
    (!isAdmin && !isSecretary && !lockedSection)
  ) {
    return <LoginView pendingProfile={profile} />;
  }

  const actor = {
    uid: fbUser.uid,
    displayName: profile.displayName || fbUser.displayName || 'School Staff',
    email: profile.email || fbUser.email || '',
  };

  const selectedStudent = students.find((s) => s.id === selectedStudentId);

  const navItems: Array<{ id: NavView; label: string; icon: typeof LayoutDashboard; group: string }> = isAdmin
    ? [
        { id: 'overview', label: 'School Overview', icon: LayoutDashboard, group: 'Main' },
        { id: 'secretary', label: 'Secretary Portal', icon: Eye, group: 'Main' },
        { id: SectionId.WESTERN, label: 'Western Education', icon: GraduationCap, group: 'Sections' },
        { id: SectionId.HADDA_FRI_SUN, label: 'Hadda (Fri–Sun)', icon: CalendarDays, group: 'Sections' },
        { id: SectionId.HADDA_SAT_WED, label: 'Hadda (Sat–Wed)', icon: BookOpen, group: 'Sections' },
        { id: 'students', label: 'Student Records', icon: Users, group: 'Finance & Records' },
        { id: 'payments', label: 'Payments & Receipts', icon: CreditCard, group: 'Finance & Records' },
        { id: 'reports', label: 'Financial Reports', icon: FileSpreadsheet, group: 'Finance & Records' },
        { id: 'bursars', label: 'Bursar Accounts', icon: ShieldCheck, group: 'Administration' },
        { id: 'settings', label: 'School Settings', icon: Settings, group: 'Administration' },
      ]
    : isSecretary
    ? [
        { id: 'secretary', label: 'Secretary Portal', icon: Eye, group: 'Oversight' },
        { id: 'students', label: 'Student Records', icon: Users, group: 'Oversight' },
        { id: 'payments', label: 'Payments & Receipts', icon: CreditCard, group: 'Oversight' },
        { id: 'reports', label: 'Financial Reports', icon: FileSpreadsheet, group: 'Oversight' },
      ]
    : [
        ...(lockedSection
          ? [{ id: lockedSection as NavView, label: SECTIONS[lockedSection].shortLabel, icon: LayoutDashboard, group: 'My Section' }]
          : []),
        { id: 'students', label: 'Students', icon: Users, group: 'My Section' },
        { id: 'payments', label: 'Payments', icon: CreditCard, group: 'My Section' },
        { id: 'reports', label: 'Section Reports', icon: FileSpreadsheet, group: 'My Section' },
      ];

  const groupedNav = navItems.reduce<Record<string, typeof navItems>>((acc, item) => {
    if (!acc[item.group]) acc[item.group] = [];
    acc[item.group].push(item);
    return acc;
  }, {});

  const currentTitle =
    activeView === 'overview'
      ? 'School Overview'
      : activeView === 'secretary'
      ? 'Secretary Portal'
      : activeView === SectionId.WESTERN || activeView === SectionId.HADDA_FRI_SUN || activeView === SectionId.HADDA_SAT_WED
      ? SECTIONS[activeView].shortLabel
      : activeView === 'students'
      ? 'Student Records'
      : activeView === 'payments'
      ? 'Payments & Receipts'
      : activeView === 'reports'
      ? 'Financial Reports'
      : activeView === 'bursars'
      ? 'Bursar Accounts'
      : 'School Settings';

  function navigateTo(view: NavView) {
    if (view === 'students') {
      setStudentListFilter({ section: lockedSection || 'all', status: 'all' });
    }
    setActiveView(view);
    setMobileMenuOpen(false);
  }

  const mobileNavItems: Array<{ id: NavView; label: string; icon: typeof LayoutDashboard }> = isSecretary
    ? [
        { id: 'secretary', label: 'Portal', icon: Eye },
        { id: 'students', label: 'Students', icon: Users },
        { id: 'payments', label: 'Payments', icon: CreditCard },
        { id: 'reports', label: 'Reports', icon: FileSpreadsheet },
      ]
    : [
        {
          id: (isAdmin ? 'overview' : lockedSection || 'overview') as NavView,
          label: 'Home',
          icon: LayoutDashboard,
        },
        { id: 'students', label: 'Students', icon: Users },
        { id: 'payments', label: 'Payments', icon: CreditCard },
        { id: 'reports', label: 'Reports', icon: FileSpreadsheet },
      ];

  return (
    <div className="min-h-screen bg-[#F4F7FB] flex">
      {/* Mobile Sidebar Backdrop */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-30 bg-[#071930]/60 lg:hidden no-print"
          onClick={() => setMobileMenuOpen(false)}
        />
      )}

      {/* Persistent Dark Blue Sidebar */}
      <aside
        className={`no-print fixed inset-y-0 left-0 z-40 w-[264px] bg-[#0B2545] text-white flex flex-col transition-transform lg:translate-x-0 lg:static lg:shrink-0 ${
          mobileMenuOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="p-5 border-b border-white/10 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() =>
              navigateTo(isAdmin ? 'overview' : isSecretary ? 'secretary' : lockedSection || 'overview')
            }
            className="flex items-center gap-3 min-w-0 text-left hover:opacity-90 transition-opacity cursor-pointer"
          >
            {!emblemError ? (
              <img
                src={SCHOOL_IDENTITY.emblemPath}
                alt="School Crest"
                referrerPolicy="no-referrer"
                onError={() => setEmblemError(true)}
                className="w-10 h-10 rounded-full object-cover bg-white shrink-0"
              />
            ) : (
              <div className="w-10 h-10 rounded-full bg-white text-[#0B2545] flex items-center justify-center font-bold text-xs shrink-0">
                MUA
              </div>
            )}
            <div className="min-w-0">
              <p className="font-arabic text-base font-bold leading-tight text-white truncate">
                {SCHOOL_IDENTITY.arabicName}
              </p>
              <p className="text-[11px] text-[#BFD7F0] truncate mt-0.5">
                {isAdmin
                  ? 'Admin · ' + profile.username
                  : isSecretary
                  ? 'Secretary · ' + profile.username
                  : `${lockedSection ? SECTIONS[lockedSection].shortLabel : 'Bursar'} · ${profile.username}`}
              </p>
            </div>
          </button>
          <button
            type="button"
            aria-label="Close navigation"
            onClick={() => setMobileMenuOpen(false)}
            className="lg:hidden p-1 text-[#DCEAF7] hover:text-white cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-5">
          {Object.entries(groupedNav).map(([group, items]) => (
            <div key={group}>
              <p className="px-3 mb-2 text-[11px] font-semibold text-[#94B4D8]">{group}</p>
              <div className="space-y-1">
                {items.map((item) => {
                  const Icon = item.icon;
                  const active = activeView === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => navigateTo(item.id)}
                      className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        active
                          ? 'bg-[#DCEAF7] text-[#0B2545] font-semibold'
                          : 'text-[#DCEAF7] hover:bg-white/10 hover:text-white'
                      }`}
                    >
                      <Icon className="w-4 h-4 shrink-0" />
                      <span className="truncate">{item.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>

        <div className="p-4 border-t border-white/10 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0">
              <p className="text-xs font-semibold text-white truncate">{profile.displayName}</p>
              <p className="text-[11px] text-[#94B4D8] truncate">{profile.email}</p>
            </div>
            <button
              type="button"
              onClick={() => {
                localStorage.removeItem('mua_learner_session');
                signOut(auth);
              }}
              aria-label="Sign out"
              title="Sign out"
              className="p-2 text-[#DCEAF7] hover:text-white hover:bg-white/10 rounded-lg transition-colors shrink-0 cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
          <button
            type="button"
            onClick={() => {
              setMobileMenuOpen(false);
              window.location.hash = '/login';
              setShowLoginPortal(true);
            }}
            className="w-full flex items-center justify-center gap-2 px-3 py-2 text-xs font-semibold text-[#0B2545] bg-[#DCEAF7] rounded-lg hover:bg-white transition-colors cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Officer Login Page</span>
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="no-print sticky top-0 z-20 h-14 sm:h-16 bg-white border-b border-[#DCE5F0] px-4 sm:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              aria-label="Open menu"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-2 -ml-2 text-[#0B2545] hover:bg-[#EEF4FB] rounded-lg cursor-pointer"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 text-sm min-w-0">
              <span className="hidden sm:inline text-[#4C627C] whitespace-nowrap shrink-0">
                Markaz Uthman
              </span>
              <span aria-hidden="true" className="hidden sm:inline text-[#C3D2E3]">
                /
              </span>
              <span className="font-semibold text-[#0B2545] truncate">{currentTitle}</span>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => {
                window.location.hash = '/login';
                setShowLoginPortal(true);
              }}
              className="flex items-center gap-1.5 px-2.5 sm:px-3 py-2 text-xs font-semibold text-[#0B2545] bg-[#EEF4FB] border border-[#DCEAF7] rounded-lg hover:bg-[#DCEAF7] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span className="sm:hidden">Login</span>
              <span className="hidden sm:inline">Login Page</span>
            </button>

            {!isSecretary ? (
              <button
                type="button"
                onClick={() =>
                  setPaymentModalState({
                    open: true,
                    section:
                      lockedSection ||
                      (activeView === SectionId.WESTERN ||
                      activeView === SectionId.HADDA_FRI_SUN ||
                      activeView === SectionId.HADDA_SAT_WED
                        ? activeView
                        : undefined),
                  })
                }
                className="flex items-center gap-1.5 px-3 sm:px-4 py-2 text-xs font-semibold text-white bg-[#0B2545] rounded-lg hover:bg-[#133B6B] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span className="sm:hidden">Pay</span>
                <span className="hidden sm:inline">Record Payment</span>
              </button>
            ) : (
              <span className="hidden sm:inline text-xs font-semibold text-[#2563EB] whitespace-nowrap shrink-0">
                Read-Only Access
              </span>
            )}
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 pb-24 lg:pb-8 max-w-[1440px] w-full mx-auto">
          {toast && (
            <div className="no-print mb-5 px-4 py-3 rounded-lg bg-[#0B2545] text-white text-xs font-semibold flex items-center justify-between gap-4">
              <span>{toast}</span>
              <button
                type="button"
                onClick={() => setToast(null)}
                className="text-[#DCEAF7] hover:text-white cursor-pointer"
              >
                Dismiss
              </button>
            </div>
          )}

          {activeView === 'secretary' && (isAdmin || isSecretary) && (
            <SecretaryPortalView
              students={students}
              payments={payments}
              settings={settings}
              secretaryName={profile.displayName}
              onViewReceipt={(p) => setActiveReceipt(p)}
              onSelectStudent={(s) => setSelectedStudentId(s.id)}
            />
          )}

          {activeView === 'overview' && isAdmin && (
            <OverviewDashboard
              mode="school"
              students={students}
              payments={payments}
              settings={settings}
              isAdmin={isAdmin}
              onSelectSection={(sec) => navigateTo(sec)}
              onOpenAddStudent={(sec) => setStudentModalState({ open: true, defaultSection: sec })}
              onOpenRecordPayment={(sec) => setPaymentModalState({ open: true, section: sec })}
              onViewReceipt={(p) => setActiveReceipt(p)}
              onViewReports={() => navigateTo('reports')}
              onLoadSampleData={async () => {
                await loadIllustrativeSampleData(actor, settings);
                showToast('Loaded 9 illustrative sample student records and verified payments.');
              }}
              onOpenFilteredStudents={(sec, status) => {
                setStudentListFilter({ section: sec, status });
                setActiveView('students');
              }}
            />
          )}

          {(activeView === SectionId.WESTERN ||
            activeView === SectionId.HADDA_FRI_SUN ||
            activeView === SectionId.HADDA_SAT_WED) &&
            !isSecretary && (
              <OverviewDashboard
                mode={activeView}
                students={students}
                payments={payments}
                settings={settings}
                isAdmin={isAdmin}
                onSelectSection={(sec) => navigateTo(sec)}
                onOpenAddStudent={(sec) => setStudentModalState({ open: true, defaultSection: sec })}
                onOpenRecordPayment={(sec) => setPaymentModalState({ open: true, section: sec })}
                onViewReceipt={(p) => setActiveReceipt(p)}
                onViewReports={() => navigateTo('reports')}
                onOpenFilteredStudents={(sec, status) => {
                  setStudentListFilter({ section: sec, status });
                  setActiveView('students');
                }}
              />
            )}

          {activeView === 'students' && !isSecretary && (
            <StudentsDirectoryView
              students={students}
              isAdmin={isAdmin}
              lockedSection={lockedSection}
              initialSectionFilter={studentListFilter.section}
              initialStatusFilter={studentListFilter.status}
              onOpenAddStudent={(sec) =>
                setStudentModalState({ open: true, defaultSection: lockedSection || sec })
              }
              onSelectStudent={(s) => setSelectedStudentId(s.id)}
              onRecordPaymentFor={(s) =>
                setPaymentModalState({ open: true, studentId: s.id, section: s.section })
              }
            />
          )}

          {activeView === 'payments' && !isSecretary && (
            <PaymentsLedgerView
              payments={payments}
              isAdmin={isAdmin}
              lockedSection={lockedSection}
              onRecordPayment={() =>
                setPaymentModalState({ open: true, section: lockedSection })
              }
              onViewReceipt={(p) => setActiveReceipt(p)}
              onVoidPayment={async (p) => {
                await voidPaymentAdmin(p);
                showToast(`Voided payment receipt ${p.receiptNumber} and restored student balance.`);
              }}
            />
          )}

          {activeView === 'reports' && (
            <ReportsView
              students={students}
              payments={payments}
              settings={settings}
              isAdmin={isAdmin || isSecretary}
              lockedSection={lockedSection}
            />
          )}

          {activeView === 'bursars' && isAdmin && (
            <BursarsAndSettingsView
              mode="bursars"
              adminUid={fbUser.uid}
              settings={settings}
              bursars={bursars}
              users={users}
            />
          )}

          {activeView === 'settings' && isAdmin && (
            <BursarsAndSettingsView
              mode="settings"
              adminUid={fbUser.uid}
              settings={settings}
              bursars={bursars}
              users={users}
            />
          )}
        </main>
      </div>

      {/* Compact Mobile Bottom Navigation Bar (lg:hidden, <= 56px height) */}
      <nav
        aria-label="Mobile navigation"
        className="no-print lg:hidden fixed bottom-0 inset-x-0 z-30 h-14 bg-white border-t border-[#DCE5F0] flex items-center justify-around px-1"
      >
        {mobileNavItems.map((item) => {
          const Icon = item.icon;
          const active = activeView === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => navigateTo(item.id)}
              className={`flex-1 h-full flex flex-col items-center justify-center gap-0.5 text-[10px] font-semibold transition-colors cursor-pointer ${
                active ? 'text-[#2563EB]' : 'text-[#4C627C]'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{item.label}</span>
            </button>
          );
        })}
        <button
          type="button"
          onClick={() => setMobileMenuOpen(true)}
          className="flex-1 h-full flex flex-col items-center justify-center gap-0.5 text-[10px] font-semibold text-[#4C627C] cursor-pointer"
        >
          <Menu className="w-4 h-4" />
          <span>More</span>
        </button>
      </nav>

      {/* Modals & Drawers */}
      {studentModalState.open && !isSecretary && (
        <StudentModal
          students={students}
          settings={settings}
          actorUid={fbUser.uid}
          isAdmin={isAdmin}
          defaultSection={studentModalState.defaultSection}
          lockedSection={lockedSection}
          editingStudent={studentModalState.editing}
          onClose={() => setStudentModalState({ open: false })}
          onSaved={() => {
            const wasEdit = Boolean(studentModalState.editing);
            setStudentModalState({ open: false });
            showToast(wasEdit ? 'Student details updated.' : 'New student registered successfully.');
          }}
        />
      )}

      {paymentModalState.open && !isSecretary && (
        <PaymentModal
          students={students}
          settings={settings}
          actor={actor}
          preselectedStudentId={paymentModalState.studentId}
          sectionScope={lockedSection || paymentModalState.section}
          onClose={() => setPaymentModalState({ open: false })}
          onRecorded={(payment) => {
            setPaymentModalState({ open: false });
            setActiveReceipt(payment);
            showToast(`Recorded payment ${payment.receiptNumber}. Revenue totals updated automatically.`);
          }}
        />
      )}

      {selectedStudent && (
        <StudentDetailDrawer
          student={selectedStudent}
          payments={payments}
          isAdmin={isAdmin}
          readOnly={isSecretary}
          onClose={() => setSelectedStudentId(null)}
          onRecordPayment={(s) => {
            setSelectedStudentId(null);
            setPaymentModalState({ open: true, studentId: s.id, section: s.section });
          }}
          onEdit={(s) => {
            setSelectedStudentId(null);
            setStudentModalState({ open: true, editing: s });
          }}
          onDelete={async (s) => {
            await deleteStudentRecord(s.id);
            setSelectedStudentId(null);
            showToast(`Removed student record ${s.regNumber}.`);
          }}
          onViewReceipt={(p) => setActiveReceipt(p)}
        />
      )}

      {activeReceipt && (
        <ReceiptModal
          payment={activeReceipt}
          student={students.find((s) => s.id === activeReceipt.studentId)}
          onClose={() => setActiveReceipt(null)}
        />
      )}
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <SchoolApp />
    </ErrorBoundary>
  );
}
