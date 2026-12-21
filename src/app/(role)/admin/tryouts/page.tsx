"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import {
  CalendarClock,
  CheckCircle2,
  Eye,
  Plus,
  Save,
  XCircle,
} from "lucide-react";
import AdminPageLayout, {
  AdminButton,
  AdminCard,
  AdminInput,
  AdminModal,
  AdminSelect,
  AdminTable,
  AdminTextarea,
} from "@/features/users/components/layouts/AdminPageLayout";
import {
  formatDateTimeWithZone,
  TRYOUT_STATUS_META,
  type SubtestRuleItem,
  type TryoutListItem,
} from "@/features/tryouts/types";

function toLocalInputValue(iso: string | null | undefined, offsetMinutes = 0): string {
  const d = iso ? new Date(iso) : new Date(Date.now() + offsetMinutes * 60_000);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export default function AdminTryoutsPage() {
  const [tryouts, setTryouts] = useState<TryoutListItem[]>([]);
  const [rules, setRules] = useState<SubtestRuleItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [savingRules, setSavingRules] = useState(false);

  const [showCreateModal, setShowCreateModal] = useState(false);
  const [createForm, setCreateForm] = useState({
    title: "",
    description: "",
    access: "FREE",
    durationMinutes: 100,
    quota: "",
  });

  const [reviewTarget, setReviewTarget] = useState<TryoutListItem | null>(null);
  const [reviewMode, setReviewMode] = useState<"APPROVE" | "REJECT">("APPROVE");
  const [reviewForm, setReviewForm] = useState({
    openAt: toLocalInputValue(null, 0),
    closeAt: toLocalInputValue(null, 7 * 24 * 60),
    durationMinutes: 100,
    quota: "",
    access: "FREE",
    reviewNote: "",
  });
  const [submittingReview, setSubmittingReview] = useState(false);

  const loadData = useCallback(async () => {
    try {
      const [tRes, rRes] = await Promise.all([
        fetch("/api/admin/tryouts", { credentials: "include", cache: "no-store" }),
        fetch("/api/tryouts/subtest-rules", { credentials: "include", cache: "no-store" }),
      ]);
      if (tRes.ok) {
        const tData = await tRes.json();
        setTryouts(tData.tryouts ?? []);
      }
      if (rRes.ok) {
        const rData = await rRes.json();
        setRules(rData.rules ?? []);
      }
    } catch {
      toast.error("Gagal memuat data tryout");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleSaveRules = async () => {
    setSavingRules(true);
    try {
      const res = await fetch("/api/admin/subtest-rules", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          rules: rules.map((r) => ({
            subtest: r.subtest,
            questionCount: Number(r.questionCount),
            correctScore: Number(r.correctScore),
            passingGrade: Number(r.passingGrade),
          })),
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        toast.error(data.message || "Gagal menyimpan aturan passing grade");
        return;
      }
      setRules(data.rules ?? rules);
      toast.success("Aturan passing grade SKD berhasil diperbarui!");
    } finally {
      setSavingRules(false);
    }
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/admin/tryouts", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({
        title: createForm.title,
        description: createForm.description || undefined,
        access: createForm.access,
        durationMinutes: Number(createForm.durationMinutes) || 100,
        quota: createForm.quota ? Number(createForm.quota) : null,
      }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      toast.error(data.message || "Gagal membuat tryout");
      return;
    }
    toast.success("Tryout baru dibuat!");
    setShowCreateModal(false);
    setCreateForm({ title: "", description: "", access: "FREE", durationMinutes: 100, quota: "" });
    await loadData();
  };

  const openReviewModal = (t: TryoutListItem, mode: "APPROVE" | "REJECT") => {
    setReviewTarget(t);
    setReviewMode(mode);
    setReviewForm({
      openAt: toLocalInputValue(t.openAt, 0),
      closeAt: toLocalInputValue(t.closeAt, 7 * 24 * 60),
      durationMinutes: t.durationMinutes || 100,
      quota: t.quota ? String(t.quota) : "",
      access: t.access,
      reviewNote: "",
    });
  };

  const handleSubmitReview = async () => {
    if (!reviewTarget) return;
    setSubmittingReview(true);
    try {
      const payload =
        reviewMode === "REJECT"
          ? { decision: "REJECT", reviewNote: reviewForm.reviewNote }
          : {
              decision: "APPROVE",
              openAt: new Date(reviewForm.openAt).toISOString(),
              closeAt: new Date(reviewForm.closeAt).toISOString(),
              durationMinutes: Number(reviewForm.durationMinutes),
              quota: reviewForm.quota ? Number(reviewForm.quota) : null,
              access: reviewForm.access,
              reviewNote: reviewForm.reviewNote || undefined,
            };

      const res = await fetch(`/api/admin/tryouts/${reviewTarget.id}/review`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify(payload),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        toast.error(data.message || "Gagal memproses review");
        return;
      }
      toast.success(
        reviewMode === "APPROVE"
          ? "Tryout disetujui dan dijadwalkan!"
          : "Tryout dikembalikan ke draf dengan catatan.",
      );
      setReviewTarget(null);
      await loadData();
    } finally {
      setSubmittingReview(false);
    }
  };

  return (
    <AdminPageLayout
      title="Manajemen Tryout SKD CPNS"
      subtitle="Setujui ajuan paket pengajar, atur jadwal, kelola passing grade, pantau ujian aktif, dan ekspor hasil."
      action={
        <AdminButton onClick={() => setShowCreateModal(true)}>
          <Plus size={15} /> Buat Tryout
        </AdminButton>
      }
    >
      <div className="space-y-6">
        {/* Passing Grade Rules */}
        <AdminCard className="p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-bold text-[#0B213F]">
                Aturan Subtes & Passing Grade SKD
              </h2>
              <p className="text-xs text-slate-400">
                Nilai awal standar BKN: TWK 65, TIU 80, TKP 166. Perubahan berlaku pada penilaian/hitung-ulang berikutnya.
              </p>
            </div>
            <AdminButton onClick={handleSaveRules} loading={savingRules}>
              <Save size={14} /> Simpan Aturan
            </AdminButton>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {rules.map((r, idx) => (
              <div key={r.subtest} className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-3">
                <p className="text-xs font-black text-[#0B213F] uppercase tracking-wider">
                  Subtes {r.subtest}
                </p>
                <div className="grid grid-cols-2 gap-2.5">
                  <AdminInput
                    label="Jumlah Soal"
                    type="number"
                    min={1}
                    max={100}
                    value={r.questionCount}
                    onChange={(e) => {
                      const next = [...rules];
                      next[idx] = { ...next[idx], questionCount: Number(e.target.value) };
                      setRules(next);
                    }}
                  />
                  <AdminInput
                    label="Passing Grade"
                    type="number"
                    min={0}
                    max={500}
                    value={r.passingGrade}
                    onChange={(e) => {
                      const next = [...rules];
                      next[idx] = { ...next[idx], passingGrade: Number(e.target.value) };
                      setRules(next);
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        </AdminCard>

        {/* All Tryouts Table */}
        <AdminTable
          headers={[
            "Tryout",
            "Pembuat",
            "Akses & Soal",
            "Jadwal",
            "Status",
            "Aksi",
          ]}
          loading={loading}
          empty={tryouts.length === 0}
        >
          {tryouts.map((t) => {
            const meta = TRYOUT_STATUS_META[t.status];
            const counts = t.subtestCounts ?? { TWK: 0, TIU: 0, TKP: 0 };
            return (
              <tr key={t.id} className="hover:bg-slate-50/60 text-xs">
                <td className="px-5 py-4">
                  <p className="font-bold text-slate-900">{t.title}</p>
                  <p className="text-[11px] text-slate-400 mt-0.5">
                    {t._count?.registrations ?? 0} pendaftar · {t._count?.attempts ?? 0} attempt
                  </p>
                </td>
                <td className="px-5 py-4">
                  <p className="font-semibold text-slate-700">{t.createdBy?.name || "-"}</p>
                  <p className="text-[10px] text-slate-400">{t.createdBy?.role}</p>
                </td>
                <td className="px-5 py-4">
                  <span
                    className={`inline-block rounded-full px-2 py-0.5 text-[10px] font-bold mb-1 ${
                      t.access === "PREMIUM"
                        ? "bg-amber-50 text-amber-700"
                        : "bg-emerald-50 text-emerald-700"
                    }`}
                  >
                    {t.access === "PREMIUM" ? "Premium" : "Gratis"}
                  </span>
                  <p className="text-[11px] text-slate-500">
                    TWK {counts.TWK} · TIU {counts.TIU} · TKP {counts.TKP}
                  </p>
                </td>
                <td className="px-5 py-4 text-[11px] text-slate-600 space-y-0.5">
                  <p>Buka: {formatDateTimeWithZone(t.openAt)}</p>
                  <p>Tutup: {formatDateTimeWithZone(t.closeAt)}</p>
                </td>
                <td className="px-5 py-4">
                  <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${meta.badgeClass}`}>
                    {meta.label}
                  </span>
                </td>
                <td className="px-5 py-4">
                  <div className="flex flex-wrap items-center gap-1.5">
                    {t.status === "SUBMITTED" && (
                      <>
                        <button
                          onClick={() => openReviewModal(t, "APPROVE")}
                          className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1.5 text-[11px] font-bold text-white hover:bg-emerald-700"
                        >
                          <CheckCircle2 size={12} /> Setujui
                        </button>
                        <button
                          onClick={() => openReviewModal(t, "REJECT")}
                          className="inline-flex items-center gap-1 rounded-lg bg-rose-500 px-2.5 py-1.5 text-[11px] font-bold text-white hover:bg-rose-600"
                        >
                          <XCircle size={12} /> Tolak
                        </button>
                      </>
                    )}
                    <Link
                      href={`/admin/tryouts/${t.id}`}
                      className="inline-flex items-center gap-1 rounded-lg bg-[#0B213F] px-3 py-1.5 text-[11px] font-bold text-[#D4AF37] hover:opacity-90"
                    >
                      <Eye size={12} /> Kelola & Pantau
                    </Link>
                  </div>
                </td>
              </tr>
            );
          })}
        </AdminTable>
      </div>

      {/* Create Modal */}
      {showCreateModal && (
        <AdminModal
          title="Buat Tryout SKD Baru (Admin)"
          onClose={() => setShowCreateModal(false)}
          footer={
            <>
              <AdminButton variant="secondary" onClick={() => setShowCreateModal(false)}>
                Batal
              </AdminButton>
              <AdminButton onClick={handleCreate}>Buat Tryout</AdminButton>
            </>
          }
        >
          <form onSubmit={handleCreate} className="space-y-3">
            <AdminInput
              label="Judul Tryout"
              required
              value={createForm.title}
              onChange={(e) => setCreateForm({ ...createForm, title: e.target.value })}
            />
            <AdminTextarea
              label="Deskripsi"
              value={createForm.description}
              onChange={(e) => setCreateForm({ ...createForm, description: e.target.value })}
            />
            <div className="grid grid-cols-3 gap-3">
              <AdminSelect
                label="Akses"
                value={createForm.access}
                onChange={(e) => setCreateForm({ ...createForm, access: e.target.value })}
              >
                <option value="FREE">Gratis</option>
                <option value="PREMIUM">Premium</option>
              </AdminSelect>
              <AdminInput
                label="Durasi (Menit)"
                type="number"
                value={createForm.durationMinutes}
                onChange={(e) =>
                  setCreateForm({ ...createForm, durationMinutes: Number(e.target.value) })
                }
              />
              <AdminInput
                label="Kuota"
                type="number"
                placeholder="Kosong = Bebas"
                value={createForm.quota}
                onChange={(e) => setCreateForm({ ...createForm, quota: e.target.value })}
              />
            </div>
          </form>
        </AdminModal>
      )}

      {/* Approve / Reject Modal */}
      {reviewTarget && (
        <AdminModal
          title={
            reviewMode === "APPROVE"
              ? `Setujui & Jadwalkan: ${reviewTarget.title}`
              : `Tolak Paket: ${reviewTarget.title}`
          }
          onClose={() => setReviewTarget(null)}
          footer={
            <>
              <AdminButton variant="secondary" onClick={() => setReviewTarget(null)}>
                Batal
              </AdminButton>
              <AdminButton
                variant={reviewMode === "REJECT" ? "danger" : "primary"}
                loading={submittingReview}
                onClick={handleSubmitReview}
              >
                {reviewMode === "APPROVE" ? "Setujui & Jadwalkan" : "Tolak dengan Catatan"}
              </AdminButton>
            </>
          }
        >
          <div className="space-y-3">
            {reviewMode === "APPROVE" ? (
              <>
                <div className="rounded-xl bg-blue-50 border border-blue-200 p-3 flex items-center gap-2 text-xs text-blue-800">
                  <CalendarClock size={16} />
                  <span>Waktu disimpan dalam UTC dan ditampilkan dalam zona waktu lokal Anda.</span>
                </div>
                <AdminInput
                  label="Waktu Buka"
                  type="datetime-local"
                  required
                  value={reviewForm.openAt}
                  onChange={(e) => setReviewForm({ ...reviewForm, openAt: e.target.value })}
                />
                <AdminInput
                  label="Waktu Tutup"
                  type="datetime-local"
                  required
                  value={reviewForm.closeAt}
                  onChange={(e) => setReviewForm({ ...reviewForm, closeAt: e.target.value })}
                />
                <div className="grid grid-cols-3 gap-3">
                  <AdminSelect
                    label="Akses"
                    value={reviewForm.access}
                    onChange={(e) => setReviewForm({ ...reviewForm, access: e.target.value })}
                  >
                    <option value="FREE">Gratis</option>
                    <option value="PREMIUM">Premium</option>
                  </AdminSelect>
                  <AdminInput
                    label="Durasi (Menit)"
                    type="number"
                    value={reviewForm.durationMinutes}
                    onChange={(e) =>
                      setReviewForm({ ...reviewForm, durationMinutes: Number(e.target.value) })
                    }
                  />
                  <AdminInput
                    label="Kuota"
                    type="number"
                    value={reviewForm.quota}
                    onChange={(e) => setReviewForm({ ...reviewForm, quota: e.target.value })}
                  />
                </div>
                <AdminTextarea
                  label="Catatan Persetujuan (Opsional)"
                  value={reviewForm.reviewNote}
                  onChange={(e) => setReviewForm({ ...reviewForm, reviewNote: e.target.value })}
                />
              </>
            ) : (
              <AdminTextarea
                label="Catatan Penolakan untuk Pengajar"
                required
                placeholder="Jelaskan soal atau pembahasan yang perlu diperbaiki..."
                value={reviewForm.reviewNote}
                onChange={(e) => setReviewForm({ ...reviewForm, reviewNote: e.target.value })}
              />
            )}
          </div>
        </AdminModal>
      )}
    </AdminPageLayout>
  );
}
