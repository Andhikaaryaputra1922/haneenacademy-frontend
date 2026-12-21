"use client";

import { useCallback, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { toast } from "sonner";
import {
  Clock,
  Download,
  History,
  KeyRound,
  RefreshCw,
  Save,
  Users,
} from "lucide-react";
import AdminPageLayout, {
  AdminButton,
  AdminCard,
  AdminInput,
  AdminModal,
  AdminSelect,
  AdminTable,
} from "@/features/users/components/layouts/AdminPageLayout";
import {
  formatCountdown,
  formatDateTimeWithZone,
  TRYOUT_STATUS_META,
  type TryoutStatus,
  type TryoutSubtest,
} from "@/features/tryouts/types";

function toLocalInput(iso: string | null | undefined): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export default function AdminTryoutDetailPage() {
  const params = useParams<{ id: string }>();
  const tryoutId = params.id;

  const [loading, setLoading] = useState(true);
  const [tryout, setTryout] = useState<any>(null);
  const [activeAttempts, setActiveAttempts] = useState<any[]>([]);
  const [stats, setStats] = useState<any>(null);
  const [keyChangeLogs, setKeyChangeLogs] = useState<any[]>([]);

  const [scheduleForm, setScheduleForm] = useState({
    title: "",
    status: "SCHEDULED" as TryoutStatus,
    access: "FREE",
    openAt: "",
    closeAt: "",
    durationMinutes: 100,
    quota: "",
  });
  const [savingSchedule, setSavingSchedule] = useState(false);
  const [extraMinutes, setExtraMinutes] = useState(10);
  const [recalculating, setRecalculating] = useState(false);

  const [editingKeyQuestion, setEditingKeyQuestion] = useState<any | null>(null);
  const [keyReason, setKeyReason] = useState("");
  const [keyOptionsDraft, setKeyOptionsDraft] = useState<
    Array<{ id: string; label: string; text: string; isCorrect: boolean; weight: number }>
  >([]);
  const [savingKey, setSavingKey] = useState(false);

  const loadAll = useCallback(async () => {
    try {
      const [tRes, aRes, sRes] = await Promise.all([
        fetch(`/api/admin/tryouts/${tryoutId}`, { credentials: "include", cache: "no-store" }),
        fetch(`/api/admin/tryouts/${tryoutId}/active-attempts`, { credentials: "include", cache: "no-store" }),
        fetch(`/api/admin/tryouts/${tryoutId}/stats`, { credentials: "include", cache: "no-store" }),
      ]);

      if (tRes.ok) {
        const tData = await tRes.json();
        const t = tData.tryout;
        setTryout(t);
        setScheduleForm({
          title: t.title,
          status: t.status,
          access: t.access,
          openAt: toLocalInput(t.openAt),
          closeAt: toLocalInput(t.closeAt),
          durationMinutes: t.durationMinutes,
          quota: t.quota ? String(t.quota) : "",
        });
      }
      if (aRes.ok) {
        const aData = await aRes.json();
        setActiveAttempts(aData.activeAttempts ?? []);
      }
      if (sRes.ok) {
        const sData = await sRes.json();
        setStats(sData.stats ?? null);
        setKeyChangeLogs(sData.keyChangeLogs ?? []);
      }
    } catch {
      toast.error("Gagal memuat detail tryout");
    } finally {
      setLoading(false);
    }
  }, [tryoutId]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const handleSaveSchedule = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingSchedule(true);
    try {
      const res = await fetch(`/api/admin/tryouts/${tryoutId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          title: scheduleForm.title,
          status: scheduleForm.status,
          access: scheduleForm.access,
          openAt: scheduleForm.openAt ? new Date(scheduleForm.openAt).toISOString() : null,
          closeAt: scheduleForm.closeAt ? new Date(scheduleForm.closeAt).toISOString() : null,
          durationMinutes: Number(scheduleForm.durationMinutes),
          quota: scheduleForm.quota ? Number(scheduleForm.quota) : null,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        toast.error(data.message || "Gagal memperbarui tryout");
        return;
      }
      toast.success("Pengaturan tryout berhasil diperbarui!");
      await loadAll();
    } finally {
      setSavingSchedule(false);
    }
  };

  const handleExtendTime = async (attemptId?: string) => {
    const res = await fetch(`/api/admin/tryouts/${tryoutId}/extend-time`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({
        ...(attemptId ? { attemptId } : {}),
        extraMinutes: Number(extraMinutes),
      }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      toast.error(data.message || "Gagal menambah waktu");
      return;
    }
    toast.success(`Berhasil menambah ${data.extraMinutes} menit untuk ${data.updatedCount} peserta!`);
    await loadAll();
  };

  const handleRecalculate = async () => {
    setRecalculating(true);
    try {
      const res = await fetch(`/api/admin/tryouts/${tryoutId}/recalculate`, {
        method: "POST",
        credentials: "include",
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        toast.error(data.message || "Gagal menghitung ulang nilai");
        return;
      }
      toast.success(`Berhasil menghitung ulang ${data.recalculatedAttempts} attempt & ranking!`);
      await loadAll();
    } finally {
      setRecalculating(false);
    }
  };

  const openEditKeyModal = (tq: any) => {
    setEditingKeyQuestion(tq);
    setKeyReason("");
    setKeyOptionsDraft(
      (tq.question?.options ?? []).map((o: any) => ({
        id: o.id,
        label: o.label,
        text: o.text,
        isCorrect: o.isCorrect,
        weight: o.weight,
      })),
    );
  };

  const handleSaveKeyChange = async () => {
    if (!editingKeyQuestion) return;
    setSavingKey(true);
    try {
      const subtest: TryoutSubtest = editingKeyQuestion.subtest;
      const res = await fetch(`/api/admin/questions/${editingKeyQuestion.questionId}/answer-key`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          tryoutId,
          reason: keyReason || "Koreksi kunci jawaban oleh Admin",
          recalculateAffectedTryouts: true,
          options: keyOptionsDraft.map((o) => ({
            optionId: o.id,
            ...(subtest === "TKP" ? { weight: o.weight } : { isCorrect: o.isCorrect }),
          })),
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        toast.error(data.message || "Gagal memperbarui kunci jawaban");
        return;
      }
      toast.success("Kunci jawaban diperbarui, riwayat dicatat, dan skor dihitung ulang!");
      setEditingKeyQuestion(null);
      await loadAll();
    } finally {
      setSavingKey(false);
    }
  };

  if (loading || !tryout) {
    return (
      <AdminPageLayout title="Memuat Tryout..." breadcrumb="Tryout SKD" breadcrumbHref="/admin/tryouts">
        <div className="h-48 rounded-2xl bg-white border border-slate-200 animate-pulse" />
      </AdminPageLayout>
    );
  }

  const meta = TRYOUT_STATUS_META[tryout.status as TryoutStatus];

  return (
    <AdminPageLayout
      title={tryout.title}
      subtitle={`Status saat ini: ${meta.label} · ${tryout._count?.registrations ?? 0} pendaftar`}
      breadcrumb="Kembali ke Daftar Tryout"
      breadcrumbHref="/admin/tryouts"
      action={
        <div className="flex flex-wrap items-center gap-2">
          <AdminButton variant="secondary" onClick={handleRecalculate} loading={recalculating}>
            <RefreshCw size={14} /> Hitung Ulang Nilai
          </AdminButton>
          <a
            href={`/api/admin/tryouts/${tryoutId}/export-csv`}
            className="inline-flex items-center gap-2 rounded-lg bg-[#0B213F] px-4 py-2.5 text-sm font-semibold text-[#D4AF37] hover:opacity-90"
          >
            <Download size={14} /> Unduh CSV
          </a>
        </div>
      }
    >
      <div className="space-y-6">
        {/* Jadwal & Pengaturan */}
        <AdminCard className="p-6">
          <form onSubmit={handleSaveSchedule} className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-[#0B213F]">Jadwal & Pengaturan Tryout</h2>
              <AdminButton type="submit" loading={savingSchedule}>
                <Save size={14} /> Simpan Perubahan
              </AdminButton>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <AdminInput
                label="Judul"
                required
                value={scheduleForm.title}
                onChange={(e) => setScheduleForm({ ...scheduleForm, title: e.target.value })}
              />
              <AdminSelect
                label="Status"
                value={scheduleForm.status}
                onChange={(e) =>
                  setScheduleForm({ ...scheduleForm, status: e.target.value as TryoutStatus })
                }
              >
                <option value="DRAFT">Draf</option>
                <option value="SUBMITTED">Diajukan</option>
                <option value="SCHEDULED">Terjadwal (Akan Datang)</option>
                <option value="ONGOING">Berlangsung</option>
                <option value="CLOSED">Ditutup (Selesai)</option>
              </AdminSelect>
              <AdminSelect
                label="Akses"
                value={scheduleForm.access}
                onChange={(e) => setScheduleForm({ ...scheduleForm, access: e.target.value })}
              >
                <option value="FREE">Gratis</option>
                <option value="PREMIUM">Premium</option>
              </AdminSelect>
              <AdminInput
                label="Waktu Buka"
                type="datetime-local"
                value={scheduleForm.openAt}
                onChange={(e) => setScheduleForm({ ...scheduleForm, openAt: e.target.value })}
              />
              <AdminInput
                label="Waktu Tutup"
                type="datetime-local"
                value={scheduleForm.closeAt}
                onChange={(e) => setScheduleForm({ ...scheduleForm, closeAt: e.target.value })}
              />
              <div className="grid grid-cols-2 gap-3">
                <AdminInput
                  label="Durasi (Menit)"
                  type="number"
                  value={scheduleForm.durationMinutes}
                  onChange={(e) =>
                    setScheduleForm({ ...scheduleForm, durationMinutes: Number(e.target.value) })
                  }
                />
                <AdminInput
                  label="Kuota"
                  type="number"
                  value={scheduleForm.quota}
                  onChange={(e) => setScheduleForm({ ...scheduleForm, quota: e.target.value })}
                />
              </div>
            </div>
          </form>
        </AdminCard>

        {/* Monitor Peserta Aktif & Tambah Waktu */}
        <AdminCard className="p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Users size={18} className="text-[#0B213F]" />
              <div>
                <h2 className="text-base font-bold text-[#0B213F]">
                  Pemantauan Peserta Aktif ({activeAttempts.length})
                </h2>
                <p className="text-xs text-slate-400">
                  Penambahan waktu hanya dapat diberikan satu kali per peserta.
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <input
                type="number"
                min={1}
                max={60}
                value={extraMinutes}
                onChange={(e) => setExtraMinutes(Number(e.target.value))}
                className="w-20 rounded-lg border border-slate-200 px-3 py-2 text-xs font-bold"
              />
              <span className="text-xs text-slate-500">menit</span>
              <AdminButton
                variant="secondary"
                disabled={activeAttempts.length === 0}
                onClick={() => handleExtendTime()}
              >
                <Clock size={14} /> Tambah Waktu Semua
              </AdminButton>
            </div>
          </div>

          <AdminTable
            headers={["Peserta", "Mulai", "Sisa Waktu", "Progres", "Tambahan", "Aksi"]}
            empty={activeAttempts.length === 0}
          >
            {activeAttempts.map((a) => (
              <tr key={a.attemptId} className="text-xs">
                <td className="px-5 py-3">
                  <p className="font-bold text-slate-800">{a.user?.name || "-"}</p>
                  <p className="text-[11px] text-slate-400">{a.user?.email}</p>
                </td>
                <td className="px-5 py-3 text-slate-600">{formatDateTimeWithZone(a.startedAt)}</td>
                <td className="px-5 py-3 font-black tabular-nums text-[#0B213F]">
                  {formatCountdown(a.remainingSeconds)}
                </td>
                <td className="px-5 py-3 text-slate-600">
                  {a.answeredCount} dijawab · {a.doubtfulCount} ragu
                </td>
                <td className="px-5 py-3">
                  {a.extraMinutesAdded > 0 ? `+${a.extraMinutesAdded} mnt` : "Belum ada"}
                </td>
                <td className="px-5 py-3">
                  <button
                    disabled={a.extraMinutesAdded > 0}
                    onClick={() => handleExtendTime(a.attemptId)}
                    className="rounded-lg bg-[#0B213F] px-3 py-1.5 text-[11px] font-bold text-[#D4AF37] disabled:opacity-40"
                  >
                    +{extraMinutes} mnt (1x)
                  </button>
                </td>
              </tr>
            ))}
          </AdminTable>
        </AdminCard>

        {/* Statistik & Distribusi Skor */}
        {stats && (
          <AdminCard className="p-6 space-y-5">
            <h2 className="text-base font-bold text-[#0B213F]">Statistik & Analisis Hasil</h2>
            <div className="grid grid-cols-2 md:grid-cols-5 gap-3 text-center">
              <div className="rounded-xl bg-slate-50 border border-slate-200 p-3">
                <p className="text-[10px] font-bold uppercase text-slate-400">Selesai</p>
                <p className="text-xl font-black text-[#0B213F]">{stats.finishedCount}</p>
              </div>
              <div className="rounded-xl bg-slate-50 border border-slate-200 p-3">
                <p className="text-[10px] font-bold uppercase text-slate-400">Lulus PG</p>
                <p className="text-xl font-black text-emerald-600">{stats.passRate}%</p>
              </div>
              <div className="rounded-xl bg-slate-50 border border-slate-200 p-3">
                <p className="text-[10px] font-bold uppercase text-slate-400">Rata-rata Total</p>
                <p className="text-xl font-black text-[#0B213F]">{stats.averages.total}</p>
              </div>
              <div className="rounded-xl bg-slate-50 border border-slate-200 p-3">
                <p className="text-[10px] font-bold uppercase text-slate-400">Rata TWK / TIU</p>
                <p className="text-lg font-black text-slate-700">
                  {stats.averages.twk} / {stats.averages.tiu}
                </p>
              </div>
              <div className="rounded-xl bg-slate-50 border border-slate-200 p-3">
                <p className="text-[10px] font-bold uppercase text-slate-400">Rata TKP</p>
                <p className="text-xl font-black text-slate-700">{stats.averages.tkp}</p>
              </div>
            </div>

            <div className="space-y-2">
              <p className="text-xs font-bold text-slate-600">Distribusi Skor Total</p>
              {stats.scoreDistribution.map((b: any) => {
                const pct = stats.finishedCount > 0 ? Math.round((b.count / stats.finishedCount) * 100) : 0;
                return (
                  <div key={b.label} className="flex items-center gap-3 text-xs">
                    <span className="w-24 font-semibold text-slate-600">{b.label}</span>
                    <div className="flex-1 h-2.5 rounded-full bg-slate-100 overflow-hidden">
                      <div className="h-full bg-[#0B213F] rounded-full" style={{ width: `${pct}%` }} />
                    </div>
                    <span className="w-16 text-right font-bold">{b.count}</span>
                  </div>
                );
              })}
            </div>

            <div>
              <p className="text-xs font-bold text-slate-600 mb-2">
                Persentase Benar (atau Bobot 5) per Soal & Koreksi Kunci Jawaban
              </p>
              <div className="max-h-96 overflow-y-auto border border-slate-200 rounded-xl divide-y divide-slate-100">
                {(tryout.questions ?? []).map((tq: any) => {
                  const qStat = (stats.questionStats ?? []).find(
                    (qs: any) => qs.questionId === tq.questionId,
                  );
                  return (
                    <div key={tq.id} className="p-3.5 flex items-center justify-between gap-3 text-xs">
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 mb-0.5">
                          <span className="font-black text-[#0B213F]">#{tq.orderNumber}</span>
                          <span className="rounded bg-slate-100 px-2 py-0.5 text-[10px] font-bold">
                            {tq.subtest}
                          </span>
                          <span className="text-emerald-700 font-bold">
                            Benar: {qStat?.correctPercentage ?? 0}%
                          </span>
                        </div>
                        <p className="text-slate-700 truncate">{tq.question?.questionText}</p>
                      </div>
                      <button
                        onClick={() => openEditKeyModal(tq)}
                        className="shrink-0 inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-[11px] font-bold text-slate-700 hover:bg-slate-50"
                      >
                        <KeyRound size={12} /> Ubah Kunci
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          </AdminCard>
        )}

        {/* Log Perubahan Kunci Jawaban */}
        <AdminCard className="p-6 space-y-3">
          <div className="flex items-center gap-2">
            <History size={17} className="text-[#0B213F]" />
            <h2 className="text-base font-bold text-[#0B213F]">Riwayat Perubahan Kunci Jawaban</h2>
          </div>
          <AdminTable headers={["Waktu", "Diubah Oleh", "Soal", "Alasan"]} empty={keyChangeLogs.length === 0}>
            {keyChangeLogs.map((log) => (
              <tr key={log.id} className="text-xs">
                <td className="px-5 py-3 text-slate-600">{formatDateTimeWithZone(log.changedAt)}</td>
                <td className="px-5 py-3 font-semibold">{log.changedBy?.name || log.changedBy?.email}</td>
                <td className="px-5 py-3 text-slate-700">
                  <span className="font-bold mr-1">[{log.question?.subtest}]</span>
                  {log.question?.questionText?.slice(0, 70)}...
                </td>
                <td className="px-5 py-3 text-slate-500">{log.reason || "-"}</td>
              </tr>
            ))}
          </AdminTable>
        </AdminCard>
      </div>

      {/* Modal Ubah Kunci Jawaban */}
      {editingKeyQuestion && (
        <AdminModal
          title={`Ubah Kunci Jawaban (${editingKeyQuestion.subtest} #${editingKeyQuestion.orderNumber})`}
          onClose={() => setEditingKeyQuestion(null)}
          footer={
            <>
              <AdminButton variant="secondary" onClick={() => setEditingKeyQuestion(null)}>
                Batal
              </AdminButton>
              <AdminButton loading={savingKey} onClick={handleSaveKeyChange}>
                Simpan & Hitung Ulang Nilai
              </AdminButton>
            </>
          }
        >
          <div className="space-y-4 text-xs">
            <p className="font-semibold text-slate-800">{editingKeyQuestion.question?.questionText}</p>
            <div className="space-y-2">
              {keyOptionsDraft.map((opt, idx) => (
                <div
                  key={opt.id}
                  className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 p-2.5"
                >
                  <span className="flex-1 text-slate-700">
                    <strong className="mr-1.5">{opt.label}.</strong>
                    {opt.text}
                  </span>
                  {editingKeyQuestion.subtest === "TKP" ? (
                    <select
                      value={opt.weight}
                      onChange={(e) => {
                        const next = [...keyOptionsDraft];
                        next[idx] = { ...next[idx], weight: Number(e.target.value) };
                        setKeyOptionsDraft(next);
                      }}
                      className="rounded-lg border border-slate-200 px-2 py-1 font-bold"
                    >
                      {[1, 2, 3, 4, 5].map((w) => (
                        <option key={w} value={w}>
                          Bobot {w}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <label className="inline-flex items-center gap-1.5 font-bold">
                      <input
                        type="radio"
                        name="adminCorrectOption"
                        checked={opt.isCorrect}
                        onChange={() =>
                          setKeyOptionsDraft((prev) =>
                            prev.map((item, i) => ({ ...item, isCorrect: i === idx })),
                          )
                        }
                      />
                      Benar
                    </label>
                  )}
                </div>
              ))}
            </div>
            <AdminInput
              label="Alasan Perubahan Kunci"
              placeholder="Contoh: Koreksi kunci sesuai naskah soal resmi"
              value={keyReason}
              onChange={(e) => setKeyReason(e.target.value)}
            />
          </div>
        </AdminModal>
      )}
    </AdminPageLayout>
  );
}
