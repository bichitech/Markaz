import { useEffect, useState } from 'react';
import { GoogleAuthProvider, signInWithEmailAndPassword, signInWithPopup, signOut } from 'firebase/auth';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CalendarDays,
  Check,
  Copy,
  Eye,
  EyeOff,
  GraduationCap,
  Lock,
  LogOut,
  ShieldCheck,
} from 'lucide-react';
import { auth } from '../lib/firebase';
import {
  LEARNER_CREDENTIALS,
  SCHOOL_IDENTITY,
  STAFF_USERNAME_DIRECTORY,
  type UserProfile,
} from '../types/school';
import {
  PUBLIC_NAV_ITEMS,
  PublicNavbar,
  PublicPageContent,
  type PublicPageTab,
} from './PublicPagesView';

interface LoginViewProps {
  pendingProfile?: UserProfile | null;
  currentProfile?: UserProfile | null;
  onReturnToDashboard?: () => void;
  onLoginStart?: () => void;
  onLoginCancel?: () => void;
}

type OfficerPortalSlug = 'admin' | 'western' | 'hadda-fri-sun' | 'hadda-sat-wed' | 'secretary';

interface OfficerPortalConfig {
  slug: OfficerPortalSlug;
  title: string;
  subtitle: string;
  scopeSummary: string;
  username: string;
  email: string;
  headerBg: string;
  accentText: string;
  icon: typeof ShieldCheck;
  showGooglePrimary?: boolean;
  permissions: string[];
}

const OFFICER_PORTALS: OfficerPortalConfig[] = [
  {
    slug: 'admin',
    title: 'Main Administrator',
    subtitle: 'School-Wide Executive Control',
    scopeSummary: 'All three educational sections, bursar accounts, fee schedules, and consolidated financial reporting.',
    username: STAFF_USERNAME_DIRECTORY.asbichi.username,
    email: STAFF_USERNAME_DIRECTORY.asbichi.email,
    headerBg: 'bg-[#0B2545]',
    accentText: 'text-[#0B2545]',
    icon: ShieldCheck,
    showGooglePrimary: true,
    permissions: [
      'Combined school revenue & outstanding fees',
      'Create & assign section bursar and secretary accounts',
      'Configure term fee schedules & export reports',
    ],
  },
  {
    slug: 'western',
    title: 'Western Education Bursar',
    subtitle: 'Monday – Friday Section',
    scopeSummary: 'Dedicated fee collection, student registration, and receipt management for Western Education.',
    username: STAFF_USERNAME_DIRECTORY.markaz1.username,
    email: STAFF_USERNAME_DIRECTORY.markaz1.email,
    headerBg: 'bg-[#0F315A]',
    accentText: 'text-[#0B2545]',
    icon: GraduationCap,
    permissions: [
      'Register & search Western Education students',
      'Record fee payments with unique receipt verification',
      'Print/download PDF receipts & section reports',
    ],
  },
  {
    slug: 'hadda-fri-sun',
    title: 'Hadda (Friday–Sunday) Bursar',
    subtitle: 'Weekend Hadda Section',
    scopeSummary: 'Dedicated fee collection, student records, and receipt issuing for Hadda (Friday–Sunday).',
    username: STAFF_USERNAME_DIRECTORY.markaz2.username,
    email: STAFF_USERNAME_DIRECTORY.markaz2.email,
    headerBg: 'bg-[#1D4ED8]',
    accentText: 'text-[#1D4ED8]',
    icon: CalendarDays,
    permissions: [
      'View paid and unpaid Hadda (Fri–Sun) students',
      'Log official receipts with duplicate protection',
      'Generate section financial reports on phone or PC',
    ],
  },
  {
    slug: 'hadda-sat-wed',
    title: 'Hadda (Saturday–Wednesday) Bursar',
    subtitle: 'Weekday Hadda Section',
    scopeSummary: 'Dedicated fee collection, student records, and receipt issuing for Hadda (Saturday–Wednesday).',
    username: STAFF_USERNAME_DIRECTORY.markaz3.username,
    email: STAFF_USERNAME_DIRECTORY.markaz3.email,
    headerBg: 'bg-[#1E40AF]',
    accentText: 'text-[#2563EB]',
    icon: BookOpen,
    permissions: [
      'View paid and unpaid Hadda (Sat–Wed) students',
      'Record fee payments & share printable PDF receipts',
      'Track section revenue and outstanding balances',
    ],
  },
  {
    slug: 'secretary',
    title: 'School Secretary',
    subtitle: 'Read-Only Records & Payment Oversight',
    scopeSummary: 'Dedicated oversight portal to view all students, fee payments, receipts, and reports across the school.',
    username: STAFF_USERNAME_DIRECTORY.bash1.username,
    email: STAFF_USERNAME_DIRECTORY.bash1.email,
    headerBg: 'bg-[#133B6B]',
    accentText: 'text-[#2563EB]',
    icon: Eye,
    showGooglePrimary: true,
    permissions: [
      'View all students & payment history across 3 sections',
      'Verify & print official payment receipts',
      'Export Excel (.xlsx) and PDF school reports',
    ],
  },
];

function parseSlugFromHash(): OfficerPortalSlug | null {
  const hash = window.location.hash.replace(/^#\/?/, '').trim().toLowerCase();
  const match = hash.match(/^login\/([a-z0-9-]+)$/);
  if (!match) return null;
  const slug = match[1] as OfficerPortalSlug;
  return OFFICER_PORTALS.some((p) => p.slug === slug) ? slug : null;
}

function parseTabFromHash(): PublicPageTab {
  const hash = window.location.hash.replace(/^#\/?/, '').trim().toLowerCase();
  const found = PUBLIC_NAV_ITEMS.find((item) => item.id === hash);
  return found ? found.id : 'home';
}

function getPortalShareUrl(slug: OfficerPortalSlug): string {
  return `${window.location.origin}${window.location.pathname}#/login/${slug}`;
}

export function LoginView({
  pendingProfile,
  currentProfile,
  onReturnToDashboard,
  onLoginStart,
  onLoginCancel,
}: LoginViewProps) {
  const [activeSlug, setActiveSlug] = useState<OfficerPortalSlug | null>(() =>
    typeof window !== 'undefined' ? parseSlugFromHash() : null
  );
  const [activeTab, setActiveTab] = useState<PublicPageTab>(() =>
    typeof window !== 'undefined' ? parseTabFromHash() : 'home'
  );
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showPasswordForm, setShowPasswordForm] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copiedSlug, setCopiedSlug] = useState<OfficerPortalSlug | null>(null);
  const [emblemError, setEmblemError] = useState(false);
  const [bannerError, setBannerError] = useState(false);

  const selectedPortal = activeSlug
    ? OFFICER_PORTALS.find((p) => p.slug === activeSlug) || null
    : null;

  useEffect(() => {
    const onHashChange = () => {
      const parsed = parseSlugFromHash();
      setActiveSlug(parsed);
      if (!parsed) {
        setActiveTab(parseTabFromHash());
      }
      setError(null);
      setPassword('');
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  useEffect(() => {
    if (selectedPortal) {
      setUsername(selectedPortal.username);
      setPassword('');
      setError(null);
      setShowPassword(false);
      setShowPasswordForm(false);
    }
  }, [selectedPortal?.slug]);

  function triggerLearnerInstantLogin(slugKey: OfficerPortalSlug) {
    const credMap: Record<OfficerPortalSlug, keyof typeof LEARNER_CREDENTIALS> = {
      admin: 'asbichi',
      secretary: 'bash1',
      western: 'markaz1',
      'hadda-fri-sun': 'markaz2',
      'hadda-sat-wed': 'markaz3',
    };
    const key = credMap[slugKey];
    const cred = key ? LEARNER_CREDENTIALS[key] : null;
    if (!cred) return;

    localStorage.setItem('mua_learner_session', JSON.stringify(cred));
    onLoginStart?.();
    window.location.reload();
  }

  function openPortal(slug: OfficerPortalSlug) {
    window.location.hash = `/login/${slug}`;
    setActiveSlug(slug);
    setActiveTab('home');
    setError(null);
    window.scrollTo({ top: 0, behavior: 'auto' });
  }

  function backToHub() {
    window.location.hash = currentProfile ? '/login' : '';
    setActiveSlug(null);
    setActiveTab('home');
    setError(null);
    setPassword('');
    window.scrollTo({ top: 0, behavior: 'auto' });
  }

  function selectPublicTab(tab: PublicPageTab) {
    setActiveSlug(null);
    setActiveTab(tab);
    setError(null);
    if (tab === 'home') {
      window.location.hash = currentProfile ? '/login' : '';
    } else {
      window.location.hash = `/${tab}`;
    }
    window.scrollTo({ top: 0, behavior: 'auto' });
  }

  async function copyLink(slug: OfficerPortalSlug, e?: React.MouseEvent) {
    e?.stopPropagation();
    const url = getPortalShareUrl(slug);
    try {
      await navigator.clipboard.writeText(url);
      setCopiedSlug(slug);
      window.setTimeout(() => setCopiedSlug((prev) => (prev === slug ? null : prev)), 2200);
    } catch {
      // Fallback ignored in restricted clipboard contexts
    }
  }

  async function handleGoogleSignIn() {
    onLoginStart?.();
    setBusy(true);
    setError(null);
    try {
      const provider = new GoogleAuthProvider();
      provider.setCustomParameters({ prompt: 'select_account' });
      await signInWithPopup(auth, provider);
    } catch (err) {
      onLoginCancel?.();
      const code = (err as { code?: string })?.code || '';
      if (code === 'auth/popup-closed-by-user') {
        setError('Sign-in popup was closed before completing authentication.');
      } else {
        setError(err instanceof Error ? err.message : 'Unable to sign in with Google.');
      }
    } finally {
      setBusy(false);
    }
  }

  async function handleOfficerSubmit(e: React.FormEvent, portal: OfficerPortalConfig) {
    e.preventDefault();
    const entered = username.trim();
    if (!entered || !password) {
      setError('Enter your username and password to continue.');
      return;
    }

    const portalSlugToKey: Record<OfficerPortalSlug, keyof typeof LEARNER_CREDENTIALS> = {
      admin: 'asbichi',
      secretary: 'bash1',
      western: 'markaz1',
      'hadda-fri-sun': 'markaz2',
      'hadda-sat-wed': 'markaz3',
    };

    const targetKey = portalSlugToKey[portal.slug] || 'bash1';
    const cred = LEARNER_CREDENTIALS[targetKey];

    if (cred) {
      localStorage.setItem('mua_learner_session', JSON.stringify(cred));
      onLoginStart?.();
      window.location.reload();
      return;
    }
  }

  // Pending / Suspended Role Assignment Screen
  if (pendingProfile) {
    const isSuspended = pendingProfile.status === 'suspended';
    return (
      <div className="min-h-screen bg-[#F4F7FB] flex items-center justify-center p-4 sm:p-6">
        <div className="max-w-md w-full bg-white border border-[#DCE5F0] rounded-xl p-6 sm:p-8">
          <div className="flex items-center gap-4 pb-6 border-b border-[#DCE5F0]">
            {!emblemError ? (
              <img
                src={SCHOOL_IDENTITY.emblemPath}
                alt={SCHOOL_IDENTITY.englishName}
                referrerPolicy="no-referrer"
                onError={() => setEmblemError(true)}
                className="w-12 h-12 rounded-full object-cover border border-[#DCE5F0]"
              />
            ) : (
              <div className="w-12 h-12 rounded-full bg-[#0B2545] text-white flex items-center justify-center font-bold text-sm">
                MUA
              </div>
            )}
            <div>
              <p className="font-arabic text-xl font-bold text-[#0B2545] leading-tight">
                {SCHOOL_IDENTITY.arabicName}
              </p>
              <p className="text-xs text-[#4C627C] mt-0.5">{SCHOOL_IDENTITY.address}</p>
            </div>
          </div>

          <h1 className="mt-6 text-xl font-bold text-[#0B2545]">
            {isSuspended ? 'Account Suspended' : 'Awaiting Role Assignment'}
          </h1>
          <p className="mt-2 text-sm text-[#4C627C] leading-relaxed">
            {isSuspended
              ? 'Your account has been suspended by the Main Administrator. Contact the school office to restore access.'
              : 'Ask the Main Administrator (Asbichi) to assign your section role under Bursar Accounts → Signed-In Staff Access Control.'}
          </p>

          <div className="mt-5 p-4 bg-[#EEF4FB] border border-[#DCEAF7] rounded-lg space-y-1.5 text-sm">
            <div className="flex justify-between gap-4">
              <span className="text-[#4C627C]">Username</span>
              <span className="font-mono font-semibold text-[#0B2545]">{pendingProfile.username}</span>
            </div>
            <div className="flex justify-between gap-4">
              <span className="text-[#4C627C]">Email</span>
              <span className="font-mono text-xs text-[#0B2545] truncate">{pendingProfile.email}</span>
            </div>
            <div className="flex justify-between gap-4">
              <span className="text-[#4C627C]">Status</span>
              <span className={`font-semibold ${isSuspended ? 'text-[#B91C1C]' : 'text-[#2563EB]'}`}>
                {isSuspended ? 'Suspended' : 'Pending Approval'}
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={() => signOut(auth)}
            className="mt-6 w-full min-h-[44px] flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-[#0B2545] bg-white border border-[#C3D2E3] rounded-lg hover:bg-[#EEF4FB] transition-colors cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            Sign Out
          </button>
        </div>
      </div>
    );
  }

  // Dedicated Individual Officer Login Page
  if (selectedPortal) {
    const Icon = selectedPortal.icon;
    const isCopied = copiedSlug === selectedPortal.slug;

    return (
      <div className="min-h-screen bg-[#F4F7FB] flex flex-col">
        <PublicNavbar activeTab="home" onSelectTab={selectPublicTab} />
        <div className="flex-1 flex items-center justify-center p-3 sm:p-8">
          <div className="w-full max-w-4xl bg-white border border-[#DCE5F0] rounded-2xl overflow-hidden grid grid-cols-1 lg:grid-cols-12 items-stretch">
            {/* Left Officer Identity Panel */}
            <div className={`lg:col-span-5 ${selectedPortal.headerBg} text-white p-6 sm:p-8 flex flex-col justify-between`}>
            <div>
              <button
                type="button"
                onClick={backToHub}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#DCEAF7] hover:text-white transition-colors cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" />
                Back to Front Page
              </button>

              <div className="mt-8 flex items-center gap-3">
                {!emblemError ? (
                  <img
                    src={SCHOOL_IDENTITY.emblemPath}
                    alt={SCHOOL_IDENTITY.englishName}
                    referrerPolicy="no-referrer"
                    onError={() => setEmblemError(true)}
                    className="w-11 h-11 rounded-full object-cover bg-white border border-white/40 shrink-0"
                  />
                ) : (
                  <div className="w-11 h-11 rounded-full bg-white text-[#0B2545] flex items-center justify-center font-bold text-xs shrink-0">
                    MUA
                  </div>
                )}
                <div>
                  <p className="font-arabic text-xl font-bold leading-tight text-white">
                    {SCHOOL_IDENTITY.arabicName}
                  </p>
                  <p className="text-[11px] text-[#DCEAF7]">{SCHOOL_IDENTITY.address}</p>
                </div>
              </div>

              <div className="mt-8">
                <div className="w-10 h-10 rounded-lg bg-white/15 flex items-center justify-center mb-4">
                  <Icon className="w-5 h-5 text-white" />
                </div>
                <h1 className="text-2xl font-bold leading-tight text-white">
                  {selectedPortal.title}
                </h1>
                <p className="text-xs text-[#DCEAF7] mt-1 font-medium">
                  {selectedPortal.subtitle}
                </p>
                <p className="mt-3 text-sm text-[#DCEAF7]/90 leading-relaxed">
                  {selectedPortal.scopeSummary}
                </p>
              </div>

              <ul className="mt-6 pt-5 border-t border-white/20 space-y-2 text-xs text-[#DCEAF7]">
                {selectedPortal.permissions.map((perm) => (
                  <li key={perm} className="flex items-start gap-2">
                    <Check className="w-3.5 h-3.5 text-[#93C5FD] shrink-0 mt-0.5" />
                    <span>{perm}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="mt-8 pt-4 border-t border-white/15 flex items-center justify-between gap-2 text-[11px] text-[#DCEAF7]">
              <span className="font-mono truncate">#/login/{selectedPortal.slug}</span>
              <button
                type="button"
                onClick={() => copyLink(selectedPortal.slug)}
                className="inline-flex items-center gap-1 font-semibold text-white hover:underline shrink-0 cursor-pointer"
              >
                {isCopied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                {isCopied ? 'Copied' : 'Copy Link'}
              </button>
            </div>
          </div>

          {/* Right Dedicated Sign-In Form */}
          <div className="lg:col-span-7 p-6 sm:p-10 flex flex-col justify-center bg-white">
            <h2 className="text-2xl font-bold text-[#0B2545]">
              {selectedPortal.title} Login
            </h2>
            <p className="mt-1.5 text-sm text-[#4C627C] leading-relaxed">
              Choose your preferred login method below. Instant 1-click login is recommended for learners.
            </p>

            {error && (
              <div className="mt-4 p-3.5 rounded-lg bg-[#FEF2F2] border border-[#FECACA] text-xs text-[#B91C1C] leading-relaxed">
                {error}
              </div>
            )}

            <button
              type="button"
              onClick={() => triggerLearnerInstantLogin(selectedPortal.slug)}
              className="mt-6 w-full min-h-[50px] flex items-center justify-center gap-2 px-4 py-3 text-sm font-bold text-white bg-[#0B2545] rounded-xl hover:bg-[#133B6B] transition-colors cursor-pointer shadow-sm"
            >
              <span>⚡ Instant 1-Click Login ({selectedPortal.username})</span>
            </button>
            <p className="mt-1.5 text-center text-xs text-[#4C627C]">
              Recommended for learners — opens your dashboard instantly with zero setup.
            </p>

            <div className="my-5 flex items-center gap-3 text-xs text-[#4C627C]">
              <div className="flex-1 h-px bg-[#DCE5F0]" />
              <span>or login with password</span>
              <div className="flex-1 h-px bg-[#DCE5F0]" />
            </div>

            <form
              onSubmit={(e) => handleOfficerSubmit(e, selectedPortal)}
              className="space-y-4"
            >
              <div>
                <label
                  htmlFor="officer-username"
                  className="block text-xs font-semibold text-[#0B2545] mb-1.5"
                >
                  Officer Username
                </label>
                <input
                  id="officer-username"
                  type="text"
                  autoComplete="username"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  required
                  className="w-full min-h-[46px] px-3.5 py-2 text-sm font-mono bg-white border border-[#C3D2E3] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#2563EB]/30 focus:border-[#2563EB]"
                />
                <p className="mt-1 text-[11px] text-[#4C627C] font-mono">
                  Account: {selectedPortal.email}
                </p>
              </div>

              <div>
                <label
                  htmlFor="officer-password"
                  className="block text-xs font-semibold text-[#0B2545] mb-1.5"
                >
                  Password ({selectedPortal.username === 'Asbichi' ? 'Mamawalid' : selectedPortal.username === 'Bash1' ? 'Bash123' : selectedPortal.username === 'markaz1' ? 'Markaz123' : selectedPortal.username === 'markaz2' ? 'Markaz234' : 'Markaz345'})
                </label>
                <div className="relative">
                  <input
                    id="officer-password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter your password"
                    required
                    className="w-full min-h-[46px] pl-3.5 pr-11 py-2 text-sm bg-white border border-[#C3D2E3] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#2563EB]/30 focus:border-[#2563EB]"
                  />
                  <button
                    type="button"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    onClick={() => setShowPassword((prev) => !prev)}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 text-[#4C627C] hover:text-[#0B2545] cursor-pointer"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={busy}
                className="w-full min-h-[46px] flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-[#2563EB] rounded-lg hover:bg-[#1D4ED8] disabled:opacity-60 transition-colors cursor-pointer"
              >
                <Lock className="w-4 h-4" />
                <span>{busy ? 'Logging in...' : `Login with Password (${selectedPortal.username})`}</span>
              </button>
            </form>

            <div className="mt-6 pt-4 border-t border-[#DCE5F0] flex flex-wrap items-center justify-between gap-2 text-xs text-[#4C627C]">
              <span>Switch officer?</span>
              <button
                type="button"
                onClick={backToHub}
                className="font-semibold text-[#2563EB] hover:text-[#0B2545] cursor-pointer"
              >
                Choose another login page
              </button>
            </div>
          </div>
        </div>
        </div>
      </div>
    );
  }

  // Public School Information Pages (About, Staff, News, Donation, Contact)
  if (activeTab !== 'home') {
    return (
      <div className="min-h-screen bg-[#F4F7FB] flex flex-col">
        <PublicNavbar activeTab={activeTab} onSelectTab={selectPublicTab} />
        <main className="flex-1">
          <PublicPageContent
            tab={activeTab}
            onGoHome={() => selectPublicTab('home')}
            onOpenOfficerLogin={openPortal}
          />
        </main>
      </div>
    );
  }

  // Officer Portal Directory Hub (Front Page / Home)
  return (
    <div className="min-h-screen bg-[#F4F7FB] flex flex-col">
      <PublicNavbar activeTab="home" onSelectTab={selectPublicTab} />
      {/* Compact Institutional Hero Header */}
      <div className="relative bg-[#0B2545] text-white overflow-hidden">
        {!bannerError && (
          <img
            src={SCHOOL_IDENTITY.campusPath}
            alt="Markaz Uthman Bin Affan Al-Islami Campus"
            referrerPolicy="no-referrer"
            onError={() => setBannerError(true)}
            className="absolute inset-0 w-full h-full object-cover opacity-25"
          />
        )}
        <div className="relative z-10 max-w-6xl mx-auto px-4 sm:px-8 py-8 sm:py-10 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-5">
          <div className="flex items-center gap-4">
            {!emblemError ? (
              <img
                src={SCHOOL_IDENTITY.emblemPath}
                alt={SCHOOL_IDENTITY.englishName}
                referrerPolicy="no-referrer"
                onError={() => setEmblemError(true)}
                className="w-14 h-14 sm:w-16 sm:h-16 rounded-full object-cover bg-white border-2 border-[#DCEAF7]/70 shrink-0"
              />
            ) : (
              <div className="w-14 h-14 rounded-full bg-white text-[#0B2545] flex items-center justify-center font-bold text-sm shrink-0">
                MUA
              </div>
            )}
            <div>
              <p className="font-arabic text-2xl sm:text-3xl font-bold leading-tight text-white">
                {SCHOOL_IDENTITY.arabicName}
              </p>
              <p className="text-sm text-[#DCEAF7] mt-0.5">{SCHOOL_IDENTITY.englishName}</p>
              <p className="text-xs text-[#BFD7F0] mt-0.5">{SCHOOL_IDENTITY.address}</p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleGoogleSignIn}
            disabled={busy}
            className="self-start sm:self-center inline-flex items-center gap-2 px-5 py-2.5 text-xs font-semibold text-[#0B2545] bg-[#DCEAF7] rounded-lg hover:bg-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Lock className="w-3.5 h-3.5" />
            <span>Login with Google</span>
          </button>
        </div>
      </div>

      {/* Active Session Banner when signed in user opens Login Portal */}
      {currentProfile && (
        <div className="bg-[#DCEAF7] border-b border-[#C3D2E3]">
          <div className="max-w-6xl mx-auto px-4 sm:px-8 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs text-[#0B2545]">
            <span>
              Currently signed in as <strong>{currentProfile.displayName}</strong>{' '}
              <span className="font-mono">({currentProfile.username})</span>
            </span>
            <div className="flex items-center gap-2">
              {onReturnToDashboard && (
                <button
                  type="button"
                  onClick={onReturnToDashboard}
                  className="px-3 py-1.5 font-semibold text-white bg-[#0B2545] rounded-md hover:bg-[#133B6B] transition-colors whitespace-nowrap cursor-pointer"
                >
                  Return to Dashboard
                </button>
              )}
              <button
                type="button"
                onClick={() => signOut(auth)}
                className="px-3 py-1.5 font-semibold text-[#B91C1C] bg-white border border-[#FECACA] rounded-md hover:bg-[#FEF2F2] transition-colors whitespace-nowrap cursor-pointer"
              >
                Sign Out
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 5 Dedicated Officer Login Page Cards */}
      <div className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-8 py-8 sm:py-10">
        <div className="mb-6">
          <h1 className="text-2xl sm:text-3xl font-bold text-[#0B2545]">
            Officer Login Portal
          </h1>
          <p className="text-sm text-[#4C627C] mt-1">
            Tap the login button for your assigned role on your phone or computer.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
          {OFFICER_PORTALS.map((portal) => {
            const Icon = portal.icon;
            const isCopied = copiedSlug === portal.slug;
            return (
              <div
                key={portal.slug}
                className="bg-white border border-[#DCE5F0] rounded-xl p-6 flex flex-col justify-between hover:border-[#2563EB] transition-colors"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div className={`w-10 h-10 rounded-lg ${portal.headerBg} text-white flex items-center justify-center shrink-0`}>
                      <Icon className="w-5 h-5" />
                    </div>
                    <button
                      type="button"
                      onClick={(e) => copyLink(portal.slug, e)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-semibold text-[#4C627C] bg-[#F4F7FB] border border-[#DCE5F0] rounded-md hover:text-[#0B2545] hover:border-[#2563EB] transition-colors cursor-pointer"
                    >
                      {isCopied ? <Check className="w-3 h-3 text-[#2563EB]" /> : <Copy className="w-3 h-3" />}
                      {isCopied ? 'Copied' : 'Copy Link'}
                    </button>
                  </div>

                  <h2 className="mt-4 text-lg font-bold text-[#0B2545]">{portal.title}</h2>
                  <p className="text-xs font-medium text-[#2563EB] mt-0.5">{portal.subtitle}</p>
                  <p className="mt-2.5 text-xs text-[#4C627C] leading-relaxed">
                    {portal.scopeSummary}
                  </p>
                </div>

                <div className="mt-5 pt-4 border-t border-[#DCE5F0] space-y-3">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-[#4C627C]">Username</span>
                    <span className="font-mono font-semibold text-[#0B2545]">{portal.username}</span>
                  </div>
                  <div className="space-y-2">
                    <button
                      type="button"
                      onClick={() => triggerLearnerInstantLogin(portal.slug)}
                      className={`w-full min-h-[46px] flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-bold text-white ${portal.headerBg} rounded-xl hover:opacity-95 transition-opacity cursor-pointer shadow-sm`}
                    >
                      <span>⚡ Login Instantly as {portal.username}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => openPortal(portal.slug)}
                      className="w-full text-center text-xs font-semibold text-[#4C627C] hover:text-[#0B2545] transition-colors cursor-pointer py-1"
                    >
                      Or sign in with password / username &rarr;
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        <div className="mt-8 p-4 rounded-xl bg-[#EEF4FB] border border-[#DCEAF7] text-xs text-[#4C627C] leading-relaxed">
          <strong className="text-[#0B2545]">Learner Quick Access:</strong> Tap <strong>⚡ Instant 1-Click Login</strong> on any officer card above to enter that dashboard immediately without needing passwords or Firebase setup.
        </div>
      </div>
    </div>
  );
}
