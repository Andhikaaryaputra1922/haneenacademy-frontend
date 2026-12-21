export type TryoutStatus = "DRAFT" | "SUBMITTED" | "SCHEDULED" | "ONGOING" | "CLOSED";
export type TryoutAccess = "FREE" | "PREMIUM";
export type TryoutSubtest = "TWK" | "TIU" | "TKP";

export interface SubtestRuleItem {
  id: string;
  subtest: TryoutSubtest;
  questionCount: number;
  correctScore: number;
  passingGrade: number;
}

export interface TryoutListItem {
  id: string;
  title: string;
  description: string | null;
  status: TryoutStatus;
  access: TryoutAccess;
  openAt: string | null;
  closeAt: string | null;
  durationMinutes: number;
  quota: number | null;
  totalQuestions: number;
  registeredCount?: number;
  isRegistered?: boolean;
  reviewNote?: string | null;
  createdBy?: { id: string; name: string | null; email: string; role?: string };
  reviewedBy?: { id: string; name: string | null } | null;
  subtestCounts?: { TWK: number; TIU: number; TKP: number };
  _count?: { registrations: number; attempts: number };
  attempt?: {
    id: string;
    status: "IN_PROGRESS" | "SUBMITTED" | "EXPIRED";
    startedAt: string;
    expiresAt: string;
    submittedAt: string | null;
  } | null;
}

export const TRYOUT_STATUS_META: Record<
  TryoutStatus,
  { label: string; badgeClass: string }
> = {
  DRAFT: { label: "Draf", badgeClass: "bg-slate-100 text-slate-600" },
  SUBMITTED: { label: "Diajukan", badgeClass: "bg-amber-50 text-amber-700" },
  SCHEDULED: { label: "Akan Datang", badgeClass: "bg-blue-50 text-blue-700" },
  ONGOING: { label: "Berlangsung", badgeClass: "bg-emerald-50 text-emerald-700" },
  CLOSED: { label: "Selesai", badgeClass: "bg-violet-50 text-violet-700" },
};

export const SUBTEST_LABELS: Record<TryoutSubtest, string> = {
  TWK: "Tes Wawasan Kebangsaan (TWK)",
  TIU: "Tes Intelegensia Umum (TIU)",
  TKP: "Tes Karakteristik Pribadi (TKP)",
};

export function formatDateTimeWithZone(iso: string | null | undefined): string {
  if (!iso) return "Belum dijadwalkan";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "-";
  return d.toLocaleString("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    timeZoneName: "short",
  });
}

export function formatCountdown(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds));
  const hrs = Math.floor(s / 3600);
  const mins = Math.floor((s % 3600) / 60);
  const secs = s % 60;
  return [hrs, mins, secs].map((v) => String(v).padStart(2, "0")).join(":");
}
