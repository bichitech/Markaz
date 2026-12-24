import { useState } from 'react';
import { Check, Plus, Trash2 } from 'lucide-react';
import {
  deleteBursarAccount,
  saveBursarAccount,
  updateSchoolSettings,
  updateUserRoleAccess,
} from '../lib/firestoreService';
import {
  AcademicTerm,
  type AssignedSection,
  type BursarAccount,
  type BursarStatus,
  formatNaira,
  type SchoolSettings,
  SectionId,
  SECTION_LIST,
  SECTIONS,
  TERMS,
  UserRole,
  type UserProfile,
} from '../types/school';

interface BursarsAndSettingsViewProps {
  mode: 'bursars' | 'settings';
  adminUid: string;
  settings: SchoolSettings;
  bursars: BursarAccount[];
  users: UserProfile[];
}

export function BursarsAndSettingsView({
  mode,
  adminUid,
  settings,
  bursars,
  users,
}: BursarsAndSettingsViewProps) {
  // Bursar form state
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | undefined>();
  const [fullName, setFullName] = useState('');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [section, setSection] = useState<SectionId>(SectionId.WESTERN);
  const [status, setStatus] = useState<BursarStatus>('active');
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  // Settings state
  const [academicYear, setAcademicYear] = useState(settings.academicYear);
  const [currentTerm, setCurrentTerm] = useState<AcademicTerm>(settings.currentTerm);
  const [westernFee, setWesternFee] = useState(String(settings.westernFee));
  const [haddaFriSunFee, setHaddaFriSunFee] = useState(String(settings.haddaFriSunFee));
  const [haddaSatWedFee, setHaddaSatWedFee] = useState(String(settings.haddaSatWedFee));

  function openNew() {
    setEditingId(undefined);
    setFullName('');
    setUsername('');
    setEmail('');
    setPhone('');
    setSection(SectionId.WESTERN);
    setStatus('active');
    setShowForm(true);
    setFeedback(null);
  }

  function openEdit(b: BursarAccount) {
    setEditingId(b.id);
    setFullName(b.fullName);
    setUsername(b.username);
    setEmail(b.email);
    setPhone(b.phone);
    setSection(b.section);
    setStatus(b.status);
    setShowForm(true);
    setFeedback(null);
  }

  async function handleSaveBursar(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setFeedback(null);
    try {
      const matchedUser = users.find(
        (u) => u.email.toLowerCase() === email.trim().toLowerCase()
      );
      await saveBursarAccount(adminUid, {
        id: editingId,
        fullName,
        username,
        email,
        phone,
        section,
        status,
        linkedUid: matchedUser?.uid || '',
      });
      if (matchedUser && matchedUser.role !== UserRole.ADMIN) {
        await updateUserRoleAccess(matchedUser.uid, {
          displayName: fullName,
          username,
          role: UserRole.BURSAR,
          assignedSection: section,
          status: status === 'active' ? 'active' : 'suspended',
        });
      }
      setShowForm(false);
      setFeedback('Bursar account saved successfully.');
    } finally {
      setBusy(false);
    }
  }

  async function handleAssignUser(
    u: UserProfile,
    role: UserRole,
    assignedSection: AssignedSection,
    accountStatus: 'active' | 'suspended' | 'pending'
  ) {
    await updateUserRoleAccess(u.uid, {
      displayName: u.displayName,
      username: u.username,
      role,
      assignedSection,
      status: accountStatus,
    });
    setFeedback(`Updated access permissions for ${u.displayName}.`);
  }

  async function handleSaveSettings(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setFeedback(null);
    try {
      await updateSchoolSettings(adminUid, {
        schoolNameAr: settings.schoolNameAr,
        schoolNameEn: settings.schoolNameEn,
        address: settings.address,
        academicYear: academicYear.trim() || '2026/2027',
        currentTerm,
        westernFee: Math.max(0, Number(westernFee) || 0),
        haddaFriSunFee: Math.max(0, Number(haddaFriSunFee) || 0),
        haddaSatWedFee: Math.max(0, Number(haddaSatWedFee) || 0),
        seeded: settings.seeded,
      });
      setFeedback('School academic session and term fees saved.');
    } finally {
      setBusy(false);
    }
  }

  if (mode === 'settings') {
    return (
      <div className="space-y-6 max-w-2xl">
        <div>
          <h1 className="text-2xl font-bold text-[#0B2545]">School Settings &amp; Fee Schedule</h1>
          <p className="text-sm text-[#4C627C] mt-0.5">
            Default term fees applied automatically when registering new students.
          </p>
        </div>

        {feedback && (
          <div className="p-3.5 rounded-lg bg-[#EEF4FB] border border-[#DCEAF7] text-xs font-semibold text-[#0B2545] flex items-center gap-2">
            <Check className="w-4 h-4 text-[#2563EB]" />
            <span>{feedback}</span>
          </div>
        )}

        <form
          onSubmit={handleSaveSettings}
          className="bg-white border border-[#DCE5F0] rounded-xl p-6 space-y-5"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="set-year" className="block text-xs font-semibold text-[#0B2545] mb-1.5">
                Academic Session
              </label>
              <input
                id="set-year"
                type="text"
                value={academicYear}
                onChange={(e) => setAcademicYear(e.target.value)}
                placeholder="2026/2027"
                className="w-full min-h-[42px] px-3 py-2 text-sm font-mono bg-white border border-[#C3D2E3] rounded-lg"
              />
            </div>

            <div>
              <label htmlFor="set-term" className="block text-xs font-semibold text-[#0B2545] mb-1.5">
                Current Term
              </label>
              <select
                id="set-term"
                value={currentTerm}
                onChange={(e) => setCurrentTerm(e.target.value as AcademicTerm)}
                className="w-full min-h-[42px] px-3 py-2 text-sm bg-white border border-[#C3D2E3] rounded-lg"
              >
                {TERMS.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="pt-4 border-t border-[#DCE5F0] space-y-4">
            <h2 className="text-sm font-bold text-[#0B2545]">Section Term Fee Schedule (₦)</h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label htmlFor="fee-western" className="block text-xs font-semibold text-[#0B2545] mb-1.5">
                  Western Education
                </label>
                <input
                  id="fee-western"
                  type="number"
                  min="0"
                  step="100"
                  value={westernFee}
                  onChange={(e) => setWesternFee(e.target.value)}
                  className="w-full min-h-[42px] px-3 py-2 text-sm font-mono tabular-nums bg-white border border-[#C3D2E3] rounded-lg"
                />
                <p className="text-[11px] text-[#4C627C] mt-1 font-mono tabular-nums">
                  {formatNaira(Number(westernFee) || 0)}
                </p>
              </div>

              <div>
                <label htmlFor="fee-hfs" className="block text-xs font-semibold text-[#0B2545] mb-1.5">
                  Hadda (Fri–Sun)
                </label>
                <input
                  id="fee-hfs"
                  type="number"
                  min="0"
                  step="100"
                  value={haddaFriSunFee}
                  onChange={(e) => setHaddaFriSunFee(e.target.value)}
                  className="w-full min-h-[42px] px-3 py-2 text-sm font-mono tabular-nums bg-white border border-[#C3D2E3] rounded-lg"
                />
                <p className="text-[11px] text-[#4C627C] mt-1 font-mono tabular-nums">
                  {formatNaira(Number(haddaFriSunFee) || 0)}
                </p>
              </div>

              <div>
                <label htmlFor="fee-hsw" className="block text-xs font-semibold text-[#0B2545] mb-1.5">
                  Hadda (Sat–Wed)
                </label>
                <input
                  id="fee-hsw"
                  type="number"
                  min="0"
                  step="100"
                  value={haddaSatWedFee}
                  onChange={(e) => setHaddaSatWedFee(e.target.value)}
                  className="w-full min-h-[42px] px-3 py-2 text-sm font-mono tabular-nums bg-white border border-[#C3D2E3] rounded-lg"
                />
                <p className="text-[11px] text-[#4C627C] mt-1 font-mono tabular-nums">
                  {formatNaira(Number(haddaSatWedFee) || 0)}
                </p>
              </div>
            </div>
          </div>

          <div className="pt-4 border-t border-[#DCE5F0] flex justify-end">
            <button
              type="submit"
              disabled={busy}
              className="px-5 py-2.5 text-sm font-semibold text-white bg-[#0B2545] rounded-lg hover:bg-[#133B6B] disabled:opacity-60 cursor-pointer"
            >
              {busy ? 'Saving...' : 'Save Fee Schedule'}
            </button>
          </div>
        </form>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#0B2545]">Bursar Accounts &amp; Permissions</h1>
          <p className="text-sm text-[#4C627C] mt-0.5">
            Assign separate bursars to Western Education, Hadda (Fri–Sun), and Hadda (Sat–Wed).
          </p>
        </div>
        <button
          type="button"
          onClick={openNew}
          className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-white bg-[#0B2545] rounded-lg hover:bg-[#133B6B] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          Add Bursar Account
        </button>
      </div>

      {feedback && (
        <div className="p-3.5 rounded-lg bg-[#EEF4FB] border border-[#DCEAF7] text-xs font-semibold text-[#0B2545] flex items-center gap-2">
          <Check className="w-4 h-4 text-[#2563EB]" />
          <span>{feedback}</span>
        </div>
      )}

      {/* Three Section Bursar Coverage Summary */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {SECTION_LIST.map((sec) => {
          const assigned = bursars.filter((b) => b.section === sec.id && b.status === 'active');
          return (
            <div key={sec.id} className="bg-white border border-[#DCE5F0] rounded-xl p-5">
              <p className="text-sm font-bold text-[#0B2545]">{sec.shortLabel} Bursar</p>
              <p className="text-xs text-[#4C627C] mt-0.5">{sec.schedule}</p>
              <div className="mt-4 pt-3 border-t border-[#DCE5F0]">
                {assigned.length === 0 ? (
                  <p className="text-xs text-[#B91C1C] font-medium">No active bursar assigned</p>
                ) : (
                  assigned.map((b) => (
                    <div key={b.id} className="text-xs mt-1">
                      <p className="font-semibold text-[#0B2545]">{b.fullName}</p>
                      <p className="font-mono text-[#4C627C]">{b.username} · {b.email}</p>
                    </div>
                  ))
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Add/Edit Bursar Form */}
      {showForm && (
        <form
          onSubmit={handleSaveBursar}
          className="bg-white border border-[#DCE5F0] rounded-xl p-6 space-y-4"
        >
          <h2 className="text-base font-bold text-[#0B2545]">
            {editingId ? 'Edit Bursar Account' : 'Create Section Bursar Account'}
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#0B2545] mb-1">Full Name</label>
              <input
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Mal. Usman Sani"
                className="w-full min-h-[40px] px-3 py-2 text-sm border border-[#C3D2E3] rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#0B2545] mb-1">Username</label>
              <input
                type="text"
                required
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="bursar_western"
                className="w-full min-h-[40px] px-3 py-2 text-sm font-mono border border-[#C3D2E3] rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#0B2545] mb-1">Login Email</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="bursar.western@gmail.com"
                className="w-full min-h-[40px] px-3 py-2 text-sm border border-[#C3D2E3] rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#0B2545] mb-1">Phone</label>
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="0803 000 0000"
                className="w-full min-h-[40px] px-3 py-2 text-sm font-mono border border-[#C3D2E3] rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#0B2545] mb-1">Assigned Section</label>
              <select
                value={section}
                onChange={(e) => setSection(e.target.value as SectionId)}
                className="w-full min-h-[40px] px-3 py-2 text-sm border border-[#C3D2E3] rounded-lg"
              >
                {SECTION_LIST.map((sec) => (
                  <option key={sec.id} value={sec.id}>
                    {sec.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#0B2545] mb-1">Status</label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as BursarStatus)}
                className="w-full min-h-[40px] px-3 py-2 text-sm border border-[#C3D2E3] rounded-lg"
              >
                <option value="active">Active</option>
                <option value="suspended">Suspended</option>
              </select>
            </div>
          </div>
          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="px-4 py-2 text-xs font-semibold text-[#4C627C] bg-white border border-[#C3D2E3] rounded-lg cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={busy}
              className="px-4 py-2 text-xs font-semibold text-white bg-[#0B2545] rounded-lg hover:bg-[#133B6B] cursor-pointer"
            >
              {busy ? 'Saving...' : 'Save Bursar Account'}
            </button>
          </div>
        </form>
      )}

      {/* Registered Bursar Directory */}
      <div className="bg-white border border-[#DCE5F0] rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-[#DCE5F0]">
          <h2 className="text-base font-bold text-[#0B2545]">Registered Bursar Directory</h2>
        </div>
        {bursars.length === 0 ? (
          <div className="p-8 text-center text-sm text-[#4C627C]">
            No bursar directory entries created yet. Add one for each educational section above.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-[#EEF4FB] text-[#4C627C] text-xs font-semibold">
                <tr>
                  <th className="text-left px-6 py-3">Name</th>
                  <th className="text-left px-4 py-3">Username</th>
                  <th className="text-left px-4 py-3">Email</th>
                  <th className="text-left px-4 py-3">Section</th>
                  <th className="text-left px-4 py-3">Status</th>
                  <th className="text-right px-6 py-3">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#DCE5F0]">
                {bursars.map((b) => (
                  <tr key={b.id}>
                    <td className="px-6 py-3 font-semibold text-[#0B2545]">{b.fullName}</td>
                    <td className="px-4 py-3 font-mono text-xs text-[#2563EB]">{b.username}</td>
                    <td className="px-4 py-3 font-mono text-xs text-[#4C627C]">{b.email}</td>
                    <td className="px-4 py-3 text-xs text-[#0B2545]">{SECTIONS[b.section].shortLabel}</td>
                    <td
                      className={`px-4 py-3 text-xs font-semibold ${
                        b.status === 'active' ? 'text-[#0B2545]' : 'text-[#B91C1C]'
                      }`}
                    >
                      {b.status === 'active' ? 'Active' : 'Suspended'}
                    </td>
                    <td className="px-6 py-3 text-right whitespace-nowrap space-x-2">
                      <button
                        type="button"
                        onClick={() => openEdit(b)}
                        className="text-xs font-semibold text-[#2563EB] hover:text-[#0B2545] cursor-pointer"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        aria-label="Remove bursar"
                        onClick={() => deleteBursarAccount(b.id)}
                        className="p-1 text-[#4C627C] hover:text-[#B91C1C] cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5 inline" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Live Signed-In Staff Access Permissions */}
      <div className="bg-white border border-[#DCE5F0] rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-[#DCE5F0]">
          <h2 className="text-base font-bold text-[#0B2545]">Signed-In Staff Access Control</h2>
          <p className="text-xs text-[#4C627C] mt-0.5">
            Assign verified Google or Email/Password logins to a specific section bursar role.
          </p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-[#EEF4FB] text-[#4C627C] text-xs font-semibold">
              <tr>
                <th className="text-left px-6 py-3">Staff Member</th>
                <th className="text-left px-4 py-3">Email</th>
                <th className="text-left px-4 py-3">Current Role</th>
                <th className="text-left px-4 py-3">Assigned Section</th>
                <th className="text-right px-6 py-3">Assign Access</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#DCE5F0]">
              {users.map((u) => (
                <tr key={u.uid}>
                  <td className="px-6 py-3 font-medium text-[#0B2545]">{u.displayName}</td>
                  <td className="px-4 py-3 font-mono text-xs text-[#4C627C]">{u.email}</td>
                  <td className="px-4 py-3 text-xs font-semibold capitalize text-[#0B2545]">
                    {u.role} · {u.status}
                  </td>
                  <td className="px-4 py-3 text-xs text-[#4C627C]">
                    {u.assignedSection === 'all'
                      ? 'All Sections'
                      : u.assignedSection === 'none'
                      ? 'Unassigned'
                      : SECTIONS[u.assignedSection as SectionId].shortLabel}
                  </td>
                  <td className="px-6 py-3 text-right whitespace-nowrap">
                    {u.role === UserRole.ADMIN ? (
                      <span className="text-xs text-[#4C627C]">Administrator</span>
                    ) : (
                      <select
                        aria-label={`Assign role for ${u.displayName}`}
                        value={
                          u.status === 'suspended'
                            ? 'suspended'
                            : u.role === UserRole.SECRETARY
                            ? 'secretary'
                            : u.assignedSection
                        }
                        onChange={(e) => {
                          const v = e.target.value;
                          if (v === 'suspended') {
                            void handleAssignUser(u, u.role === UserRole.SECRETARY ? UserRole.SECRETARY : UserRole.BURSAR, u.assignedSection, 'suspended');
                          } else if (v === 'none') {
                            void handleAssignUser(u, UserRole.PENDING, 'none', 'pending');
                          } else if (v === 'secretary') {
                            void handleAssignUser(u, UserRole.SECRETARY, 'all', 'active');
                          } else {
                            void handleAssignUser(u, UserRole.BURSAR, v as SectionId, 'active');
                          }
                        }}
                        className="px-2.5 py-1.5 text-xs font-semibold text-[#0B2545] bg-[#F4F7FB] border border-[#C3D2E3] rounded-md"
                      >
                        <option value="none">Pending (No Access)</option>
                        <option value={SectionId.WESTERN}>markaz1 — Western Bursar</option>
                        <option value={SectionId.HADDA_FRI_SUN}>markaz2 — Hadda (Fri–Sun) Bursar</option>
                        <option value={SectionId.HADDA_SAT_WED}>markaz3 — Hadda (Sat–Wed) Bursar</option>
                        <option value="secretary">Bash1 — School Secretary (Read-Only All)</option>
                        <option value="suspended">Suspend Account</option>
                      </select>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Staff Username Mapping Reference */}
      <div className="p-5 rounded-xl bg-[#EEF4FB] border border-[#DCEAF7] text-xs text-[#4C627C] space-y-2 leading-relaxed">
        <p className="font-semibold text-[#0B2545]">Configured Staff Username Accounts (set passwords in Firebase Console):</p>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 font-mono text-[11px] text-[#0B2545]">
          <div>Asbichi → bichitech2@gmail.com (Admin)</div>
          <div>markaz1 → markaz1@markazuthman.edu.ng (Western)</div>
          <div>markaz2 → markaz2@markazuthman.edu.ng (Fri–Sun)</div>
          <div>markaz3 → markaz3@markazuthman.edu.ng (Sat–Wed)</div>
          <div>Bash1 → goggobashir75@gmail.com (Secretary)</div>
        </div>
        <p>
          Enable <strong>Email/Password</strong> in Firebase Console → Authentication → Sign-in method and add each account with its password (passwords are never stored in app code).
        </p>
      </div>
    </div>
  );
}
