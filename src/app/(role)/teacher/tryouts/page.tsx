"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  AlertCircle,
  BarChart3,
  CheckCircle2,
  Edit3,
  Plus,
  Send,
  Target,
} from "lucide-react";
import TeacherPageLayout, {
  TeacherButton,
  TeacherCard,
  TeacherEmptyState,
} from "@/features/users/components/layouts/TeacherPageLayout";
import { TRYOUT_STATUS_META, type TryoutListItem } from "@/features/tryouts/types";

export default function TeacherTryoutsPage() {
  const router = useRouter();
  const [tryouts, setTryouts] = useState<TryoutListItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [creating, setCreating] = useState(false);
  const [form, setForm] = useState({
    title: "",
    description: "",
    access: "FREE",
    durationMinutes: 100,
    quota: "",
  });

  const loadTryouts = useCallback(async () => {
    try {
      const res = await fetch("/api/teacher/tryouts", { credentials: "include", cache: "no-store" });
      if (!res.ok) throw new Error("Gagal memuat paket tryout");
      const data = await res.json();
      setTryouts(data.tryouts ?? []);
    } catch (err: any) {
      toast.error(err.message || "Gagal memuat data");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadTryouts();
  }, [loadTryouts]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreating(true);
    try {
      const res = await fetch("/api/teacher/tryouts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          title: form.title,
          description: form.description || undefined,
          access: form.access,
          durationMinutes: Number(form.durationMinutes) || 100,
          quota: form.quota ? Number(form.quota) : null,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        toast.error(data.message || "Gagal membuat paket tryout");
        return;
      }
      toast.success("Paket tryout draf berhasil dibuat!");
      setShowCreateModal(false);
      setForm({ title: "", description: "", access: "FREE", durationMinutes: 100, quota: "" });
      router.push(`/teacher/tryouts/${data.tryout.id}`);
    } finally {
      setCreating(false);
    }
  };

  const handleQuickSubmit = async (id: string) => {
    const res = await fetch(`/api/teacher/tryouts/${id}/submit`, {
      method: "POST",
      credentials: "include",
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      toast.error(data.message || "Gagal mengajukan paket tryout");
      return;
    }
    toast.success("Paket berhasil diajukan ke Admin untuk ditinjau!");
    await loadTryouts();
  };

  return (
    <TeacherPageLayout
      title="Tryout SKD CPNS"
      subtitle="Susun paket tryout dari bank soal (30 TWK, 35 TIU, 45 TKP), isi pembahasan, ajukan, dan pantau statistik."
      action={
        <TeacherButton onClick={() => setShowCreateModal(true)}>
          <Plus size={15} /> Buat Paket Tryout
        </TeacherButton>
      }
    >
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {[1, 2].map((i) => (
            <div key={i} className="h-48 rounded-2xl bg-white border border-slate-200 animate-pulse" />
          ))}
        </div>
      ) : tryouts.length === 0 ? (
        <TeacherEmptyState
          icon={<Target size={28} />}
          title="Belum ada paket tryout buatan Anda"
          subtitle="Klik 'Buat Paket Tryout' untuk mulai menyusun paket SKD CPNS."
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {tryouts.map((t) => {
            const meta = TRYOUT_STATUS_META[t.status];
            const counts = t.subtestCounts ?? { TWK: 0, TIU: 0, TKP: 0 };
            const isComplete = counts.TWK === 30 && counts.TIU === 35 && counts.TKP === 45;
            const isDraft = t.status === "DRAFT";

            return (
              <TeacherCard key={t.id} className="p-6 flex flex-col justify-between gap-4">
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${meta.badgeClass}`}>
                      {meta.label}
                    </span>
                    <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[10px] font-bold text-slate-600">
                      {t.access === "PREMIUM" ? "Premium" : "Gratis"} · {t.durationMinutes} menit
                    </span>
                  </div>

                  <div>
                    <h2 className="text-lg font-bold text-[#0B213F]">{t.title}</h2>
                    {t.description && (
                      <p className="mt-1 text-xs text-slate-500 line-clamp-2">{t.description}</p>
                    )}
                  </div>

                  {t.reviewNote && isDraft && (
                    <div className="rounded-xl bg-rose-50 border border-rose-200 p-3 flex items-start gap-2 text-xs text-rose-700">
                      <AlertCircle size={14} className="shrink-0 mt-0.5" />
                      <div>
                        <span className="font-bold">Catatan Penolakan Admin:</span> {t.reviewNote}
                      </div>
                    </div>
                  )}

                  {/* Subtest Composition */}
                  <div className="grid grid-cols-3 gap-2 pt-1 text-center text-xs">
                    <div className="rounded-xl bg-slate-50 border border-slate-200 py-2">
                      <p className="text-[10px] font-bold text-slate-400">TWK</p>
                      <p className={`font-black ${counts.TWK === 30 ? "text-emerald-600" : "text-[#0B213F]"}`}>
                        {counts.TWK} / 30
                      </p>
                    </div>
                    <div className="rounded-xl bg-slate-50 border border-slate-200 py-2">
                      <p className="text-[10px] font-bold text-slate-400">TIU</p>
                      <p className={`font-black ${counts.TIU === 35 ? "text-emerald-600" : "text-[#0B213F]"}`}>
                        {counts.TIU} / 35
                      </p>
                    </div>
                    <div className="rounded-xl bg-slate-50 border border-slate-200 py-2">
                      <p className="text-[10px] font-bold text-slate-400">TKP</p>
                      <p className={`font-black ${counts.TKP === 45 ? "text-emerald-600" : "text-[#0B213F]"}`}>
                        {counts.TKP} / 45
                      </p>
                    </div>
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
                  <Link
                    href={`/teacher/tryouts/${t.id}`}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[#0B213F] px-3.5 py-2 text-xs font-bold text-[#D4AF37] hover:opacity-90"
                  >
                    {isDraft ? <Edit3 size={13} /> : <BarChart3 size={13} />}
                    {isDraft ? "Susun Soal & Pembahasan" : "Detail & Statistik"}
                  </Link>

                  {isDraft && (
                    <button
                      onClick={() => handleQuickSubmit(t.id)}
                      disabled={!isComplete}
                      title={!isComplete ? "Lengkapi 30 TWK, 35 TIU, 45 TKP terlebih dahulu" : "Ajukan ke Admin"}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-xs font-bold text-emerald-700 hover:bg-emerald-100 disabled:opacity-40 disabled:cursor-not-allowed"
                    >
                      {isComplete ? <CheckCircle2 size={13} /> : <Send size={13} />}
                      Ajukan Paket
                    </button>
                  )}
                </div>
              </TeacherCard>
            );
          })}
        </div>
      )}

      {/* Create Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4">
          <form
            onSubmit={handleCreate}
            className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl space-y-4"
          >
            <h3 className="text-lg font-black text-[#0B213F]">Buat Paket Tryout Baru</h3>
            <div className="space-y-3">
              <div>
                <label className="block text-[11px] font-bold uppercase text-slate-400 mb-1">
                  Judul Tryout *
                </label>
                <input
                  required
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  placeholder="Contoh: Tryout SKD CPNS Persiapan Tahap 2"
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#0B213F]/20"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold uppercase text-slate-400 mb-1">
                  Deskripsi
                </label>
                <textarea
                  rows={3}
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  placeholder="Informasi singkat materi atau target tryout..."
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#0B213F]/20"
                />
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-[11px] font-bold uppercase text-slate-400 mb-1">
                    Akses
                  </label>
                  <select
                    value={form.access}
                    onChange={(e) => setForm({ ...form, access: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm bg-white"
                  >
                    <option value="FREE">Gratis</option>
                    <option value="PREMIUM">Premium</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-bold uppercase text-slate-400 mb-1">
                    Durasi (Menit)
                  </label>
                  <input
                    type="number"
                    min={10}
                    max={300}
                    value={form.durationMinutes}
                    onChange={(e) => setForm({ ...form, durationMinutes: Number(e.target.value) })}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold uppercase text-slate-400 mb-1">
                    Kuota (Opsional)
                  </label>
                  <input
                    type="number"
                    min={1}
                    placeholder="Tak terbatas"
                    value={form.quota}
                    onChange={(e) => setForm({ ...form, quota: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm"
                  />
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
              <TeacherButton variant="ghost" onClick={() => setShowCreateModal(false)}>
                Batal
              </TeacherButton>
              <TeacherButton type="submit" disabled={creating}>
                {creating ? "Menyimpan..." : "Simpan Draf"}
              </TeacherButton>
            </div>
          </form>
        </div>
      )}
    </TeacherPageLayout>
  );
}
