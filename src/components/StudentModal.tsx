import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { generateNextRegNumber, registerStudent, updateStudentDetails } from '../lib/firestoreService';
import {
  type Gender,
  getDefaultFeeForSection,
  type SchoolSettings,
  SectionId,
  SECTION_LIST,
  SECTIONS,
  type Student,
} from '../types/school';

interface StudentModalProps {
  students: Student[];
  settings: SchoolSettings;
  actorUid: string;
  isAdmin: boolean;
  defaultSection?: SectionId;
  lockedSection?: SectionId;
  editingStudent?: Student;
  onClose: () => void;
  onSaved: () => void;
}

export function StudentModal({
  students,
  settings,
  actorUid,
  isAdmin,
  defaultSection,
  lockedSection,
  editingStudent,
  onClose,
  onSaved,
}: StudentModalProps) {
  const initialSection = editingStudent?.section || lockedSection || defaultSection || SectionId.WESTERN;
  const [section, setSection] = useState<SectionId>(initialSection);
  const [regNumber, setRegNumber] = useState(
    editingStudent?.regNumber || generateNextRegNumber(students, initialSection)
  );
  const [fullName, setFullName] = useState(editingStudent?.fullName || '');
  const [gender, setGender] = useState<Gender>(editingStudent?.gender || 'male');
  const [classLevel, setClassLevel] = useState(
    editingStudent?.classLevel || SECTIONS[initialSection].classLevels[0]
  );
  const [guardianName, setGuardianName] = useState(editingStudent?.guardianName || '');
  const [guardianPhone, setGuardianPhone] = useState(editingStudent?.guardianPhone || '');
  const [termFee, setTermFee] = useState(
    String(editingStudent?.termFee ?? getDefaultFeeForSection(settings, initialSection))
  );
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!editingStudent) {
      setRegNumber(generateNextRegNumber(students, section));
      setClassLevel(SECTIONS[section].classLevels[0]);
      setTermFee(String(getDefaultFeeForSection(settings, section)));
    }
  }, [section, editingStudent]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (!fullName.trim() || fullName.trim().length < 2) {
      setError('Enter the student full name.');
      return;
    }
    const feeVal = Math.max(0, Number(termFee) || 0);

    setBusy(true);
    try {
      if (editingStudent) {
        await updateStudentDetails(editingStudent.id, isAdmin, editingStudent, {
          fullName,
          gender,
          classLevel,
          guardianName,
          guardianPhone,
          termFee: isAdmin ? feeVal : undefined,
        });
      } else {
        await registerStudent(actorUid, {
          regNumber,
          fullName,
          gender,
          section,
          classLevel,
          guardianName,
          guardianPhone,
          termFee: feeVal,
          academicYear: settings.academicYear,
          currentTerm: settings.currentTerm,
        });
      }
      onSaved();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save student record.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 bg-[#071930]/60 flex items-center justify-center p-4 overflow-y-auto">
      <div className="w-full max-w-lg bg-white border border-[#DCE5F0] rounded-xl overflow-hidden my-auto">
        <div className="flex items-center justify-between gap-4 px-6 py-4 bg-[#EEF4FB] border-b border-[#DCE5F0]">
          <div>
            <h2 className="text-lg font-bold text-[#0B2545]">
              {editingStudent ? 'Edit Student Record' : 'Register New Student'}
            </h2>
            <p className="text-xs text-[#4C627C] mt-0.5">
              {settings.currentTerm} · {settings.academicYear}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-1.5 text-[#4C627C] hover:text-[#0B2545] rounded-lg hover:bg-white transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {error && (
            <div className="p-3 rounded-lg bg-[#FEF2F2] border border-[#FECACA] text-xs text-[#B91C1C]">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="stu-section" className="block text-xs font-semibold text-[#0B2545] mb-1.5">
                Educational Section
              </label>
              <select
                id="stu-section"
                value={section}
                onChange={(e) => setSection(e.target.value as SectionId)}
                disabled={Boolean(editingStudent || lockedSection)}
                className="w-full min-h-[42px] px-3 py-2 text-sm bg-white border border-[#C3D2E3] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#2563EB]/30 disabled:bg-[#EEF4FB]"
              >
                {SECTION_LIST.map((sec) => (
                  <option key={sec.id} value={sec.id}>
                    {sec.shortLabel}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="stu-reg" className="block text-xs font-semibold text-[#0B2545] mb-1.5">
                Unique Student ID
              </label>
              <input
                id="stu-reg"
                type="text"
                value={regNumber}
                onChange={(e) => setRegNumber(e.target.value.toUpperCase())}
                disabled={Boolean(editingStudent)}
                required
                className="w-full min-h-[42px] px-3 py-2 text-sm font-mono bg-white border border-[#C3D2E3] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#2563EB]/30 disabled:bg-[#EEF4FB]"
              />
            </div>
          </div>

          <div>
            <label htmlFor="stu-name" className="block text-xs font-semibold text-[#0B2545] mb-1.5">
              Student Full Name
            </label>
            <input
              id="stu-name"
              type="text"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="e.g. Amina Yusuf Danjuma"
              required
              className="w-full min-h-[42px] px-3 py-2 text-sm bg-white border border-[#C3D2E3] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#2563EB]/30"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="stu-gender" className="block text-xs font-semibold text-[#0B2545] mb-1.5">
                Gender
              </label>
              <select
                id="stu-gender"
                value={gender}
                onChange={(e) => setGender(e.target.value as Gender)}
                className="w-full min-h-[42px] px-3 py-2 text-sm bg-white border border-[#C3D2E3] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#2563EB]/30"
              >
                <option value="male">Male</option>
                <option value="female">Female</option>
              </select>
            </div>

            <div>
              <label htmlFor="stu-class" className="block text-xs font-semibold text-[#0B2545] mb-1.5">
                Class / Level
              </label>
              <select
                id="stu-class"
                value={classLevel}
                onChange={(e) => setClassLevel(e.target.value)}
                className="w-full min-h-[42px] px-3 py-2 text-sm bg-white border border-[#C3D2E3] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#2563EB]/30"
              >
                {SECTIONS[section].classLevels.map((lvl) => (
                  <option key={lvl} value={lvl}>
                    {lvl}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="stu-guardian" className="block text-xs font-semibold text-[#0B2545] mb-1.5">
                Parent / Guardian Name
              </label>
              <input
                id="stu-guardian"
                type="text"
                value={guardianName}
                onChange={(e) => setGuardianName(e.target.value)}
                placeholder="e.g. Alhaji Bello Usman"
                className="w-full min-h-[42px] px-3 py-2 text-sm bg-white border border-[#C3D2E3] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#2563EB]/30"
              />
            </div>

            <div>
              <label htmlFor="stu-phone" className="block text-xs font-semibold text-[#0B2545] mb-1.5">
                Guardian Phone
              </label>
              <input
                id="stu-phone"
                type="tel"
                value={guardianPhone}
                onChange={(e) => setGuardianPhone(e.target.value)}
                placeholder="0803 000 0000"
                className="w-full min-h-[42px] px-3 py-2 text-sm font-mono bg-white border border-[#C3D2E3] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#2563EB]/30"
              />
            </div>
          </div>

          <div>
            <label htmlFor="stu-fee" className="block text-xs font-semibold text-[#0B2545] mb-1.5">
              Term School Fee (₦)
            </label>
            <input
              id="stu-fee"
              type="number"
              min="0"
              step="100"
              value={termFee}
              onChange={(e) => setTermFee(e.target.value)}
              disabled={Boolean(editingStudent && !isAdmin)}
              className="w-full min-h-[42px] px-3 py-2 text-sm font-mono tabular-nums bg-white border border-[#C3D2E3] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#2563EB]/30 disabled:bg-[#EEF4FB]"
            />
          </div>

          <div className="pt-3 flex items-center justify-end gap-3 border-t border-[#DCE5F0]">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 text-sm font-semibold text-[#4C627C] bg-white border border-[#C3D2E3] rounded-lg hover:bg-[#EEF4FB] transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={busy}
              className="px-5 py-2.5 text-sm font-semibold text-white bg-[#0B2545] rounded-lg hover:bg-[#133B6B] disabled:opacity-50 transition-colors cursor-pointer"
            >
              {busy ? 'Saving...' : editingStudent ? 'Save Changes' : 'Register Student'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
