"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  CalendarDays,
  CheckCircle2,
  Clock,
  Crown,
  FileCheck2,
  Lock,
  Play,
  Sparkles,
  Target,
  Users,
} from "lucide-react";
import {
  formatDateTimeWithZone,
  TRYOUT_STATUS_META,
  type TryoutListItem,
  type TryoutSubtest,
} from "@/features/tryouts/types";

type TabKey = "ongoing" | "upcoming" | "closed";

export default function StudentTryoutsPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<TabKey>("ongoing");
  const [isPremiumUser, setIsPremiumUser] = useState(false);
  const [rules, setRules] = useState<Record<TryoutSubtest, { correctScore: number; passingGrade: number }> | null>(null);
  const [grouped, setGrouped] = useState<{
    upcoming: TryoutListItem[];
    ongoing: TryoutListItem[];
    closed: TryoutListItem[];
  }>({ upcoming: [], ongoing: [], closed: [] });
  const [busyId, setBusyId] = useState<string | null>(null);

  const loadTryouts = useCallback(async () => {
    try {
      const res = await fetch("/api/tryouts", { credentials: "include", cache: "no-store" });
      if (!res.ok) throw new Error("Gagal memuat daftar tryout");
      const data = await res.json();
      setIsPremiumUser(Boolean(data.isPremiumUser));
      setRules(data.subtestRules ?? null);
      setGrouped(data.grouped ?? { upcoming: [], ongoing: [], closed: [] });
    } catch (err: any) {
      toast.error(err.message || "Gagal memuat tryout");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadTryouts();
  }, [loadTryouts]);

  const handleRegister = async (tryout: TryoutListItem) => {
    setBusyId(tryout.id);
    try {
      const res = await fetch(`/api/tryouts/${tryout.id}/register`, {
        method: "POST",
        credentials: "include",
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        toast.error(data.message || "Gagal mendaftar tryout");
        return;
      }
      toast.success("Berhasil mendaftar ke tryout!");
      await loadTryouts();
    } finally {
      setBusyId(null);
    }
  };

  const handleStartExam = async (tryout: TryoutListItem) => {
    setBusyId(tryout.id);
    try {
      const res = await fetch(`/api/tryouts/${tryout.id}/start`, {
        method: "POST",
        credentials: "include",
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        toast.error(data.message || "Tidak dapat memulai ujian");
        await loadTryouts();
        return;
      }
      router.push(`/student/tryouts/${tryout.id}/exam`);
    } finally {
      setBusyId(null);
    }
  };

  const currentList = grouped[tab];
  const tabs: Array<{ key: TabKey; label: string; count: number }> = [
    { key: "ongoing", label: "Berlangsung", count: grouped.ongoing.length },
    { key: "upcoming", label: "Akan Datang", count: grouped.upcoming.length },
    { key: "closed", label: "Selesai", count: grouped.closed.length },
  ];

  return (
    <main className="min-h-screen bg-[#F8FAFC] pb-20">
      <div className="mx-auto max-w-6xl px-6 md:px-10 py-8 space-y-6">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-slate-400 mb-1">
              Simulasi CAT BKN
            </p>
            <h1 className="text-2xl md:text-3xl font-black tracking-tight text-[#0B213F]">
              Tryout SKD CPNS
            </h1>
            <p className="mt-1 text-sm text-slate-500">
              Latihan terukur TWK, TIU, dan TKP dengan timer server, penilaian standar passing grade, serta pembahasan lengkap.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-bold border ${
                isPremiumUser
                  ? "bg-amber-50 text-amber-800 border-amber-200"
                  : "bg-white text-slate-600 border-slate-200"
              }`}
            >
              <Crown size={14} className={isPremiumUser ? "text-[#D4AF37]" : "text-slate-400"} />
              {isPremiumUser ? "Akun Paket Premium" : "Akun Paket Gratis"}
            </span>
            {!isPremiumUser && (
              <Link
                href="/student/packages"
                className="inline-flex items-center gap-1.5 rounded-full bg-[#0B213F] px-4 py-1.5 text-xs font-bold text-[#D4AF37] hover:opacity-90 transition"
              >
                <Sparkles size={13} />
                Upgrade Premium
              </Link>
            )}
          </div>
        </div>

        {/* Passing Grade Info Banner */}
        {rules && (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {(["TWK", "TIU", "TKP"] as TryoutSubtest[]).map((sub) => (
              <div
                key={sub}
                className="rounded-2xl border border-slate-200 bg-white px-4 py-3 flex items-center justify-between shadow-sm"
              >
                <div>
                  <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">
                    Passing Grade {sub}
                  </p>
                  <p className="text-lg font-black text-[#0B213F] mt-0.5">
                    Minimal {rules[sub]?.passingGrade ?? "-"}
                  </p>
                </div>
                <div className="h-9 w-9 rounded-xl bg-[#0B213F]/5 text-[#0B213F] flex items-center justify-center">
                  <Target size={18} />
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Tabs */}
        <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-3">
          {tabs.map((t) => {
            const active = tab === t.key;
            return (
              <button
                key={t.key}
                onClick={() => setTab(t.key)}
                className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition-all ${
                  active
                    ? "bg-[#0B213F] text-[#D4AF37] shadow-sm"
                    : "bg-white text-slate-600 border border-slate-200 hover:bg-slate-50"
                }`}
              >
                <span>{t.label}</span>
                <span
                  className={`rounded-full px-2 py-0.5 text-[10px] font-black ${
                    active ? "bg-[#D4AF37] text-[#0B213F]" : "bg-slate-100 text-slate-500"
                  }`}
                >
                  {t.count}
                </span>
              </button>
            );
          })}
        </div>

        {/* List */}
        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {[1, 2].map((i) => (
              <div key={i} className="h-56 rounded-2xl bg-white border border-slate-200 animate-pulse" />
            ))}
          </div>
        ) : currentList.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-200 bg-white py-16 text-center">
            <Target size={32} className="mx-auto text-slate-300 mb-3" />
            <p className="text-sm font-bold text-slate-600">Belum ada tryout pada kategori ini</p>
            <p className="text-xs text-slate-400 mt-1">
              Silakan cek tab lainnya untuk melihat jadwal tryout yang tersedia.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {currentList.map((tryout) => {
              const statusMeta = TRYOUT_STATUS_META[tryout.status];
              const isPremiumLocked = tryout.access === "PREMIUM" && !isPremiumUser;
              const isFinished =
                tryout.attempt?.status === "SUBMITTED" || tryout.attempt?.status === "EXPIRED";
              const isInProgress = tryout.attempt?.status === "IN_PROGRESS";
              const isBusy = busyId === tryout.id;

              return (
                <div
                  key={tryout.id}
                  className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 flex flex-col justify-between gap-5"
                >
                  <div className="space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${statusMeta.badgeClass}`}>
                        {statusMeta.label}
                      </span>
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                          tryout.access === "PREMIUM"
                            ? "bg-amber-50 text-amber-700 border border-amber-200"
                            : "bg-emerald-50 text-emerald-700 border border-emerald-200"
                        }`}
                      >
                        {tryout.access === "PREMIUM" ? <Crown size={11} /> : null}
                        {tryout.access === "PREMIUM" ? "Premium" : "Gratis"}
                      </span>
                    </div>

                    <div>
                      <h2 className="text-lg font-bold text-[#0B213F]">{tryout.title}</h2>
                      {tryout.description && (
                        <p className="mt-1 text-xs text-slate-500 line-clamp-2">{tryout.description}</p>
                      )}
                    </div>

                    <div className="grid grid-cols-2 gap-2.5 pt-2 text-xs text-slate-600">
                      <div className="flex items-start gap-2">
                        <CalendarDays size={14} className="text-slate-400 shrink-0 mt-0.5" />
                        <div>
                          <p className="text-[10px] font-bold uppercase text-slate-400">Waktu Buka</p>
                          <p className="font-semibold">{formatDateTimeWithZone(tryout.openAt)}</p>
                        </div>
                      </div>
                      <div className="flex items-start gap-2">
                        <CalendarDays size={14} className="text-slate-400 shrink-0 mt-0.5" />
                        <div>
                          <p className="text-[10px] font-bold uppercase text-slate-400">Waktu Tutup</p>
                          <p className="font-semibold">{formatDateTimeWithZone(tryout.closeAt)}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <Clock size={14} className="text-slate-400 shrink-0" />
                        <span>
                          Durasi <strong>{tryout.durationMinutes} menit</strong> · {tryout.totalQuestions} soal
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Users size={14} className="text-slate-400 shrink-0" />
                        <span>
                          {tryout.registeredCount ?? 0}
                          {tryout.quota ? ` / ${tryout.quota}` : ""} peserta terdaftar
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
                    {isPremiumLocked ? (
                      <div className="w-full flex flex-col sm:flex-row sm:items-center justify-between gap-2 rounded-xl bg-amber-50 border border-amber-200 px-3.5 py-2.5">
                        <div className="flex items-center gap-2 text-xs font-semibold text-amber-800">
                          <Lock size={14} className="shrink-0" />
                          <span>Khusus Paket Premium. Upgrade paket untuk mendaftar.</span>
                        </div>
                        <Link
                          href="/student/packages"
                          className="shrink-0 rounded-lg bg-[#0B213F] px-3 py-1.5 text-[11px] font-bold text-[#D4AF37] text-center"
                        >
                          Lihat Paket
                        </Link>
                      </div>
                    ) : isFinished ? (
                      <div className="w-full flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-600">
                          <CheckCircle2 size={15} />
                          Sudah Dikumpulkan
                        </span>
                        <Link
                          href={`/student/tryouts/${tryout.id}/result`}
                          className="inline-flex items-center gap-2 rounded-xl bg-[#0B213F] px-4 py-2 text-xs font-bold text-[#D4AF37] hover:opacity-90 transition"
                        >
                          <FileCheck2 size={14} />
                          {tryout.status === "CLOSED" ? "Hasil & Pembahasan" : "Lihat Hasil"}
                        </Link>
                      </div>
                    ) : !tryout.isRegistered ? (
                      tryout.status === "CLOSED" ? (
                        <span className="text-xs font-semibold text-slate-400">
                          Tryout telah berakhir (Anda belum terdaftar).
                        </span>
                      ) : (
                        <button
                          onClick={() => handleRegister(tryout)}
                          disabled={isBusy}
                          className="w-full rounded-xl bg-[#0B213F] px-4 py-2.5 text-xs font-bold text-[#D4AF37] hover:opacity-90 disabled:opacity-50 transition"
                        >
                          {isBusy ? "Mendaftar..." : "Daftar Tryout"}
                        </button>
                      )
                    ) : tryout.status === "SCHEDULED" ? (
                      <div className="w-full flex items-center justify-between rounded-xl bg-blue-50 px-3.5 py-2.5 text-xs font-semibold text-blue-700">
                        <span>Terdaftar. Ujian dapat dimulai saat jadwal buka.</span>
                        <CheckCircle2 size={15} />
                      </div>
                    ) : tryout.status === "ONGOING" ? (
                      <button
                        onClick={() => handleStartExam(tryout)}
                        disabled={isBusy}
                        className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-bold text-white hover:bg-emerald-700 disabled:opacity-50 transition"
                      >
                        <Play size={14} />
                        {isBusy
                          ? "Memuat ruang ujian..."
                          : isInProgress
                            ? "Lanjutkan Ujian"
                            : "Mulai Kerjakan Tryout"}
                      </button>
                    ) : (
                      <span className="text-xs font-semibold text-slate-400">
                        Tryout telah ditutup.
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </main>
  );
}
