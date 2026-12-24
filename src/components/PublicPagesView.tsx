import { useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  CalendarDays,
  CheckCircle2,
  Clock,
  GraduationCap,
  HeartHandshake,
  Mail,
  MapPin,
  Menu,
  Newspaper,
  Phone,
  ShieldCheck,
  Users,
  X,
} from 'lucide-react';
import { SCHOOL_IDENTITY, SECTION_LIST, STAFF_USERNAME_DIRECTORY } from '../types/school';

export type PublicPageTab = 'home' | 'about' | 'staff' | 'news' | 'donation' | 'contact';

export const PUBLIC_NAV_ITEMS: Array<{ id: PublicPageTab; label: string }> = [
  { id: 'home', label: 'Home' },
  { id: 'about', label: 'About' },
  { id: 'staff', label: 'Staff' },
  { id: 'news', label: 'News' },
  { id: 'donation', label: 'Donation' },
  { id: 'contact', label: 'Contact' },
];

interface PublicNavbarProps {
  activeTab: PublicPageTab;
  onSelectTab: (tab: PublicPageTab) => void;
}

export function PublicNavbar({ activeTab, onSelectTab }: PublicNavbarProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [emblemError, setEmblemError] = useState(false);

  function handleNav(tab: PublicPageTab) {
    onSelectTab(tab);
    setMenuOpen(false);
  }

  return (
    <header className="sticky top-0 z-30 bg-[#0B2545] border-b border-white/10 text-white">
      <div className="max-w-6xl mx-auto px-4 sm:px-8 h-16 flex items-center justify-between gap-4">
        <button
          type="button"
          onClick={() => handleNav('home')}
          className="flex items-center gap-3 min-w-0 text-left hover:opacity-90 transition-opacity cursor-pointer"
        >
          {!emblemError ? (
            <img
              src={SCHOOL_IDENTITY.emblemPath}
              alt={SCHOOL_IDENTITY.englishName}
              referrerPolicy="no-referrer"
              onError={() => setEmblemError(true)}
              className="w-9 h-9 rounded-full object-cover bg-white border border-white/40 shrink-0"
            />
          ) : (
            <div className="w-9 h-9 rounded-full bg-white text-[#0B2545] flex items-center justify-center font-bold text-xs shrink-0">
              MUA
            </div>
          )}
          <div className="min-w-0">
            <p className="font-arabic text-base sm:text-lg font-bold leading-tight text-white truncate">
              {SCHOOL_IDENTITY.arabicName}
            </p>
            <p className="hidden sm:block text-[11px] text-[#BFD7F0] truncate">
              Kaduna · School Portal
            </p>
          </div>
        </button>

        {/* Desktop Single-Line Navigation */}
        <nav aria-label="Primary navigation" className="hidden md:flex items-center gap-1">
          {PUBLIC_NAV_ITEMS.map((item) => {
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNav(item.id)}
                className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-[#DCEAF7] text-[#0B2545]'
                    : item.id === 'donation'
                    ? 'bg-[#B91C1C] text-white hover:bg-[#991B1B]'
                    : 'text-[#DCEAF7] hover:bg-white/10 hover:text-white'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* Mobile Hamburger */}
        <button
          type="button"
          aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
          onClick={() => setMenuOpen((prev) => !prev)}
          className="md:hidden p-2 -mr-2 text-[#DCEAF7] hover:text-white hover:bg-white/10 rounded-lg cursor-pointer"
        >
          {menuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </div>

      {/* Mobile Dropdown Navigation */}
      {menuOpen && (
        <nav
          aria-label="Mobile navigation"
          className="md:hidden bg-[#0F315A] border-t border-white/10 px-4 py-3 grid grid-cols-2 gap-2"
        >
          {PUBLIC_NAV_ITEMS.map((item) => {
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNav(item.id)}
                className={`px-3 py-2.5 rounded-lg text-xs font-semibold text-left transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#DCEAF7] text-[#0B2545]'
                    : item.id === 'donation'
                    ? 'bg-[#B91C1C] text-white'
                    : 'bg-white/5 text-[#DCEAF7] hover:bg-white/10'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>
      )}
    </header>
  );
}

interface PublicPageContentProps {
  tab: Exclude<PublicPageTab, 'home'>;
  onGoHome: () => void;
  onOpenOfficerLogin: (slug: 'admin' | 'western' | 'hadda-fri-sun' | 'hadda-sat-wed' | 'secretary') => void;
}

const SCHOOL_NEWS = [
  {
    id: 'news-1',
    date: '2026/2027 Session',
    category: 'Academic Calendar',
    title: 'Registration Open for All Three Educational Sections',
    summary:
      'Parents and guardians can now register students for Western Education (Monday–Friday), Hadda (Friday–Sunday), and Hadda (Saturday–Wednesday) at ER 9 Makama Road, Unguwar Kanawa, Kaduna.',
  },
  {
    id: 'news-2',
    date: 'First Term',
    category: 'Bursar Notice',
    title: 'Digital Fee Receipts & Duplicate Verification Active',
    summary:
      'Every fee payment recorded by our section bursars is automatically issued a verified official receipt number so parents and school leadership have clear, accurate records.',
  },
  {
    id: 'news-3',
    date: 'Weekend & Weekday',
    category: 'Hadda Program',
    title: 'Tahfiz & Hadda Revision Schedule Update',
    summary:
      'Students in both Friday–Sunday and Saturday–Wednesday Hadda sections are encouraged to attend morning assembly promptly and bring their Qur’an revision logs.',
  },
];

const DONATION_CAUSES = [
  {
    title: 'Student Scholarship Fund',
    description:
      'Help sponsor term tuition and study materials for orphaned and underprivileged students across Western Education and Hadda sections.',
    icon: GraduationCap,
  },
  {
    title: 'Qur’an Copies & Islamic Books',
    description:
      'Support the provision of Mushaf copies, Tajweed primers, and classroom learning books for our weekday and weekend Hadda classes.',
    icon: BookOpen,
  },
  {
    title: 'Classroom & Facility Upkeep',
    description:
      'Contribute toward seating, lighting, chalkboards, drinking water, and a clean learning environment at Makama Road, Kaduna.',
    icon: HeartHandshake,
  },
];

export function PublicPageContent({
  tab,
  onGoHome,
  onOpenOfficerLogin,
}: PublicPageContentProps) {
  const [contactName, setContactName] = useState('');
  const [contactPhone, setContactPhone] = useState('');
  const [contactMessage, setContactMessage] = useState('');
  const [contactSubmitted, setContactSubmitted] = useState(false);

  if (tab === 'about') {
    return (
      <div className="max-w-6xl mx-auto px-4 sm:px-8 py-8 sm:py-12 space-y-8">
        <div className="bg-white border border-[#DCE5F0] rounded-2xl p-6 sm:p-10">
          <p className="font-arabic text-2xl sm:text-3xl font-bold text-[#0B2545]">
            {SCHOOL_IDENTITY.arabicName}
          </p>
          <h1 className="mt-2 text-2xl sm:text-3xl font-bold text-[#0B2545]">
            About {SCHOOL_IDENTITY.englishName}
          </h1>
          <p className="mt-3 text-sm sm:text-base text-[#4C627C] leading-relaxed max-w-3xl">
            Located at {SCHOOL_IDENTITY.address}, our school combines strong moral and Qur’anic
            upbringing with structured Western education. We serve families across Kaduna through
            three well-organized sections supported by transparent bursar record-keeping and
            centralized administration.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {SECTION_LIST.map((sec) => {
            const Icon =
              sec.id === 'western'
                ? GraduationCap
                : sec.id === 'hadda_fri_sun'
                ? CalendarDays
                : BookOpen;
            return (
              <div
                key={sec.id}
                className="bg-white border border-[#DCE5F0] rounded-xl p-6 flex flex-col justify-between"
              >
                <div>
                  <div className="w-10 h-10 rounded-lg bg-[#EEF4FB] text-[#0B2545] flex items-center justify-center">
                    <Icon className="w-5 h-5" />
                  </div>
                  <h2 className="mt-4 text-lg font-bold text-[#0B2545]">{sec.label}</h2>
                  <p className="text-xs font-semibold text-[#2563EB] mt-1">{sec.schedule}</p>
                  <p className="mt-3 text-xs text-[#4C627C] leading-relaxed">
                    Levels include {sec.classLevels.slice(0, 4).join(', ')}
                    {sec.classLevels.length > 4 ? ` and ${sec.classLevels.length - 4} more.` : '.'}
                  </p>
                </div>
                <p className="mt-4 pt-3 border-t border-[#DCE5F0] text-xs font-mono text-[#0B2545]">
                  ID Prefix: {sec.prefix}
                </p>
              </div>
            );
          })}
        </div>

        <div className="flex justify-end">
          <button
            type="button"
            onClick={onGoHome}
            className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#0B2545] rounded-lg hover:bg-[#133B6B] transition-colors cursor-pointer"
          >
            <span>Go to Officer Login Portal</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    );
  }

  if (tab === 'staff') {
    const staffCards: Array<{
      slug: 'admin' | 'secretary' | 'western' | 'hadda-fri-sun' | 'hadda-sat-wed';
      name: string;
      roleLabel: string;
      username: string;
      scope: string;
      accentBg: string;
    }> = [
      {
        slug: 'admin',
        name: STAFF_USERNAME_DIRECTORY.asbichi.displayName,
        roleLabel: 'Main Administrator',
        username: STAFF_USERNAME_DIRECTORY.asbichi.username,
        scope: 'Oversees all three educational sections, bursars, fee schedules, and overall school revenue.',
        accentBg: 'bg-[#0B2545]',
      },
      {
        slug: 'secretary',
        name: STAFF_USERNAME_DIRECTORY.bash1.displayName,
        roleLabel: 'School Secretary',
        username: STAFF_USERNAME_DIRECTORY.bash1.username,
        scope: 'Maintains administrative oversight of student records, payments, receipts, and reports.',
        accentBg: 'bg-[#133B6B]',
      },
      {
        slug: 'western',
        name: STAFF_USERNAME_DIRECTORY.markaz1.displayName,
        roleLabel: 'Section Bursar',
        username: STAFF_USERNAME_DIRECTORY.markaz1.username,
        scope: 'Handles Western Education (Monday–Friday) student records, fee payments, and receipts.',
        accentBg: 'bg-[#0F315A]',
      },
      {
        slug: 'hadda-fri-sun',
        name: STAFF_USERNAME_DIRECTORY.markaz2.displayName,
        roleLabel: 'Section Bursar',
        username: STAFF_USERNAME_DIRECTORY.markaz2.username,
        scope: 'Handles Hadda (Friday–Sunday) student records, fee payments, and receipts.',
        accentBg: 'bg-[#1D4ED8]',
      },
      {
        slug: 'hadda-sat-wed',
        name: STAFF_USERNAME_DIRECTORY.markaz3.displayName,
        roleLabel: 'Section Bursar',
        username: STAFF_USERNAME_DIRECTORY.markaz3.username,
        scope: 'Handles Hadda (Saturday–Wednesday) student records, fee payments, and receipts.',
        accentBg: 'bg-[#1E40AF]',
      },
    ];

    return (
      <div className="max-w-6xl mx-auto px-4 sm:px-8 py-8 sm:py-12 space-y-6">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-[#0B2545]">School Staff &amp; Leadership</h1>
          <p className="mt-1.5 text-sm text-[#4C627C]">
            Administrative officers and section bursars managing {SCHOOL_IDENTITY.englishName}.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {staffCards.map((member) => (
            <div
              key={member.slug}
              className="bg-white border border-[#DCE5F0] rounded-xl p-6 flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center gap-3">
                  <div className={`w-10 h-10 rounded-lg ${member.accentBg} text-white flex items-center justify-center shrink-0`}>
                    {member.slug === 'admin' ? (
                      <ShieldCheck className="w-5 h-5" />
                    ) : (
                      <Users className="w-5 h-5" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <h2 className="text-base font-bold text-[#0B2545] truncate">{member.name}</h2>
                    <p className="text-xs font-semibold text-[#2563EB]">{member.roleLabel}</p>
                  </div>
                </div>
                <p className="mt-3 text-xs text-[#4C627C] leading-relaxed">{member.scope}</p>
              </div>
              <div className="mt-5 pt-4 border-t border-[#DCE5F0] flex items-center justify-between gap-2">
                <span className="text-xs font-mono text-[#4C627C]">ID: {member.username}</span>
                <button
                  type="button"
                  onClick={() => onOpenOfficerLogin(member.slug)}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#0B2545] hover:text-[#2563EB] cursor-pointer"
                >
                  <span>Staff Login</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (tab === 'news') {
    return (
      <div className="max-w-6xl mx-auto px-4 sm:px-8 py-8 sm:py-12 space-y-6">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-[#0B2545]">School News &amp; Announcements</h1>
          <p className="mt-1.5 text-sm text-[#4C627C]">
            Updates from the administration office at {SCHOOL_IDENTITY.address}.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {SCHOOL_NEWS.map((item) => (
            <article
              key={item.id}
              className="bg-white border border-[#DCE5F0] rounded-xl p-6 flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-semibold text-[#2563EB]">{item.category}</span>
                  <span className="font-mono text-[#4C627C]">{item.date}</span>
                </div>
                <h2 className="mt-3 text-lg font-bold text-[#0B2545] leading-snug">{item.title}</h2>
                <p className="mt-2.5 text-sm text-[#4C627C] leading-relaxed">{item.summary}</p>
              </div>
              <div className="mt-5 pt-3 border-t border-[#DCE5F0] flex items-center gap-2 text-xs text-[#4C627C]">
                <Newspaper className="w-3.5 h-3.5 text-[#0B2545]" />
                <span>Official School Notice</span>
              </div>
            </article>
          ))}
        </div>
      </div>
    );
  }

  if (tab === 'donation') {
    return (
      <div className="max-w-6xl mx-auto px-4 sm:px-8 py-8 sm:py-12 space-y-8">
        <div className="bg-[#0B2545] text-white rounded-2xl p-6 sm:p-10">
          <h1 className="text-2xl sm:text-3xl font-bold">Support &amp; Donations (Sadaqah Jariyah)</h1>
          <p className="mt-2.5 text-sm sm:text-base text-[#DCEAF7] leading-relaxed max-w-2xl">
            Partner with {SCHOOL_IDENTITY.englishName} to support Qur’anic education, student
            scholarships, and safe learning spaces in Unguwar Kanawa, Kaduna.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {DONATION_CAUSES.map((cause) => {
            const Icon = cause.icon;
            return (
              <div key={cause.title} className="bg-white border border-[#DCE5F0] rounded-xl p-6">
                <div className="w-10 h-10 rounded-lg bg-[#FEF2F2] text-[#B91C1C] flex items-center justify-center">
                  <Icon className="w-5 h-5" />
                </div>
                <h2 className="mt-4 text-lg font-bold text-[#0B2545]">{cause.title}</h2>
                <p className="mt-2 text-sm text-[#4C627C] leading-relaxed">{cause.description}</p>
              </div>
            );
          })}
        </div>

        <div className="bg-white border border-[#DCE5F0] rounded-xl p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="space-y-1">
            <h2 className="text-lg font-bold text-[#0B2545]">How to Make a Contribution</h2>
            <p className="text-sm text-[#4C627C] leading-relaxed">
              Visit the school bursar office at <strong>{SCHOOL_IDENTITY.address}</strong> to
              confirm official bank transfer details and receive a verified official donation receipt.
            </p>
          </div>
          <button
            type="button"
            onClick={onGoHome}
            className="px-5 py-2.5 text-xs font-semibold text-white bg-[#B91C1C] rounded-lg hover:bg-[#991B1B] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Back to Home
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-8 py-8 sm:py-12">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-5 space-y-5">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold text-[#0B2545]">Contact Us</h1>
            <p className="mt-1.5 text-sm text-[#4C627C]">
              Reach the administration office of {SCHOOL_IDENTITY.englishName} in Kaduna.
            </p>
          </div>

          <div className="bg-white border border-[#DCE5F0] rounded-xl p-6 space-y-4 text-sm">
            <div className="flex items-start gap-3">
              <MapPin className="w-5 h-5 text-[#2563EB] shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold text-[#0B2545]">School Address</p>
                <p className="text-[#4C627C] mt-0.5">{SCHOOL_IDENTITY.address}</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <Clock className="w-5 h-5 text-[#2563EB] shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold text-[#0B2545]">Section Hours</p>
                <p className="text-[#4C627C] mt-0.5">Western Education: Monday – Friday</p>
                <p className="text-[#4C627C]">Hadda Weekend: Friday – Sunday</p>
                <p className="text-[#4C627C]">Hadda Weekday: Saturday – Wednesday</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <Mail className="w-5 h-5 text-[#2563EB] shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold text-[#0B2545]">Administration Office</p>
                <p className="text-[#4C627C] font-mono text-xs mt-0.5">
                  {SCHOOL_IDENTITY.bootstrappedAdminEmail}
                </p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <Phone className="w-5 h-5 text-[#2563EB] shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold text-[#0B2545]">In-Person Enquiries</p>
                <p className="text-[#4C627C] mt-0.5">
                  Visit the Secretary or Bursar desk during school hours.
                </p>
              </div>
            </div>
          </div>
        </div>

        <div className="lg:col-span-7 bg-white border border-[#DCE5F0] rounded-xl p-6 sm:p-8">
          <h2 className="text-lg font-bold text-[#0B2545]">Send an Enquiry</h2>
          <p className="mt-1 text-xs text-[#4C627C]">
            Leave your contact details and message for the school administration desk.
          </p>

          {contactSubmitted ? (
            <div className="mt-6 p-5 rounded-xl bg-[#EEF4FB] border border-[#DCEAF7] space-y-2">
              <div className="flex items-center gap-2 text-[#0B2545] font-semibold text-sm">
                <CheckCircle2 className="w-5 h-5 text-[#2563EB]" />
                <span>Enquiry Recorded</span>
              </div>
              <p className="text-xs text-[#4C627C] leading-relaxed">
                Thank you, <strong>{contactName}</strong>. For urgent admission, receipt, or
                donation requests, please visit the school office at {SCHOOL_IDENTITY.address}.
              </p>
              <button
                type="button"
                onClick={() => {
                  setContactSubmitted(false);
                  setContactName('');
                  setContactPhone('');
                  setContactMessage('');
                }}
                className="mt-2 px-4 py-2 text-xs font-semibold text-white bg-[#0B2545] rounded-lg hover:bg-[#133B6B] cursor-pointer"
              >
                Send Another Message
              </button>
            </div>
          ) : (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!contactName.trim() || !contactMessage.trim()) return;
                setContactSubmitted(true);
              }}
              className="mt-5 space-y-4"
            >
              <div>
                <label htmlFor="contact-name" className="block text-xs font-semibold text-[#0B2545] mb-1.5">
                  Full Name
                </label>
                <input
                  id="contact-name"
                  type="text"
                  value={contactName}
                  onChange={(e) => setContactName(e.target.value)}
                  placeholder="Parent, guardian, or visitor name"
                  required
                  className="w-full min-h-[44px] px-3.5 py-2 text-sm bg-white border border-[#C3D2E3] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#2563EB]/30 focus:border-[#2563EB]"
                />
              </div>
              <div>
                <label htmlFor="contact-phone" className="block text-xs font-semibold text-[#0B2545] mb-1.5">
                  Phone Number
                </label>
                <input
                  id="contact-phone"
                  type="tel"
                  value={contactPhone}
                  onChange={(e) => setContactPhone(e.target.value)}
                  placeholder="e.g. 080..."
                  className="w-full min-h-[44px] px-3.5 py-2 text-sm bg-white border border-[#C3D2E3] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#2563EB]/30 focus:border-[#2563EB]"
                />
              </div>
              <div>
                <label htmlFor="contact-msg" className="block text-xs font-semibold text-[#0B2545] mb-1.5">
                  Message
                </label>
                <textarea
                  id="contact-msg"
                  rows={4}
                  value={contactMessage}
                  onChange={(e) => setContactMessage(e.target.value)}
                  placeholder="Write your question about admissions, school fees, or Hadda classes..."
                  required
                  className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#C3D2E3] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#2563EB]/30 focus:border-[#2563EB]"
                />
              </div>
              <button
                type="submit"
                className="px-5 py-2.5 text-sm font-semibold text-white bg-[#0B2545] rounded-lg hover:bg-[#133B6B] transition-colors cursor-pointer"
              >
                Submit Enquiry
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
