"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { toast } from "sonner";
import {
  ArrowLeft,
  BarChart3,
  BookOpenCheck,
  Check,
  Layers,
  Plus,
  Save,
  Send,
  Sparkles,
  Trash2,
} from "lucide-react";
import TeacherPageLayout, {
  TeacherButton,
  TeacherCard,
  TeacherSearch,
} from "@/features/users/components/layouts/TeacherPageLayout";
import { TRYOUT_STATUS_META, type TryoutSubtest } from "@/features/tryouts/types";

interface BankQuestion {
  id: string;
  subtest: TryoutSubtest;
  topic: string | null;
  questionText: string;
  explanation: string | null;
  isSample: boolean;
  options: Array<{
    id: string;
    label: string;
    text: string;
    isCorrect: boolean;
    weight: number;
  }>;
}

interface TryoutDetail {
  id: string;
  title: string;
  description: string | null;
  status: "DRAFT" | "SUBMITTED" | "SCHEDULED" | "ONGOING" | "CLOSED";
  access: "FREE" | "PREMIUM";
  durationMinutes: number;
  quota: number | null;
  reviewNote: string | null;
  questions: Array<{
    id: string;
    questionId: string;
    subtest: TryoutSubtest;
    orderNumber: number;
    question: BankQuestion;
  }>;
}

interface TryoutStats {
  registrationsCount: number;
  attemptsCount: number;
  finishedCount: number;
  passCount: number;
  passRate: number;
  averages: { total: number; twk: number; tiu: number; tkp: number };
  highestScore: number;
  lowestScore: number;
  scoreDistribution: Array<{ label: string; count: number }>;
  questionStats: Array<{
    questionId: string;
    subtest: TryoutSubtest;
    orderNumber: number;
    questionText: string;
    answeredCount: number;
    correctPercentage: number;
  }>;
}

export default function TeacherTryoutDetailPage() {
  const params = useParams<{ id: string }>();
  const tryoutId = params.id;

  const [tab, setTab] = useState<"compose" | "explanations" | "stats">("compose");
  const [loading, setLoading] = useState(true);
  const [tryout, setTryout] = useState<TryoutDetail | null>(null);
  const [bank, setBank] = useState<BankQuestion[]>([]);
  const [stats, setStats] = useState<TryoutStats | null>(null);
  const [subtestFilter, setSubtestFilter] = useState<TryoutSubtest>("TWK");
  const [searchBank, setSearchBank] = useState("");
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [savingComposition, setSavingComposition] = useState(false);
  const [explanationDrafts, setExplanationDrafts] = useState<Record<string, string>>({});
  const [savingExplanationId, setSavingExplanationId] = useState<string | null>(null);
  const [showNewQuestionModal, setShowNewQuestionModal] = useState(false);
  const [newQuestion, setNewQuestion] = useState({
    subtest: "TWK" as TryoutSubtest,
    topic: "",
    questionText: "",
    explanation: "",
    correctIndex: 0,
    options: [
      { label: "A", text: "", weight: 5 },
      { label: "B", text: "", weight: 4 },
      { label: "C", text: "", weight: 3 },
      { label: "D", text: "", weight: 2 },
      { label: "E", text: "", weight: 1 },
    ],
  });

  const loadAll = useCallback(async () => {
    try {
      const [tRes, bRes, sRes] = await Promise.all([
        fetch(`/api/teacher/tryouts/${tryoutId}`, { credentials: "include", cache: "no-store" }),
        fetch("/api/question-bank", { credentials: "include", cache: "no-store" }),
        fetch(`/api/teacher/tryouts/${tryoutId}/stats`, { credentials: "include", cache: "no-store" }),
      ]);

      const tData = await tRes.json().catch(() => ({}));
      if (!tRes.ok) throw new Error(tData.message || "Gagal memuat detail tryout");

      const detail: TryoutDetail = tData.tryout;
      setTryout(detail);
      setSelectedIds(detail.questions.map((q) => q.questionId));

      const expMap: Record<string, string> = {};
      for (const q of detail.questions) {
        expMap[q.questionId] = q.question.explanation ?? "";
      }
      setExplanationDrafts(expMap);

      if (bRes.ok) {
        const bData = await bRes.json();
        setBank(bData.questions ?? []);
      }
      if (sRes.ok) {
        const sData = await sRes.json();
        setStats(sData.stats ?? null);
      }
    } catch (err: any) {
      toast.error(err.message || "Gagal memuat data");
    } finally {
      setLoading(false);
    }
  }, [tryoutId]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const isDraft = tryout?.status === "DRAFT";

  const selectedSet = useMemo(() => new Set(selectedIds), [selectedIds]);
  const counts = useMemo(() => {
    const bankMap = new Map(bank.map((b) => [b.id, b.subtest]));
    const c = { TWK: 0, TIU: 0, TKP: 0 };
    for (const id of selectedIds) {
      const sub = bankMap.get(id) ?? tryout?.questions.find((q) => q.questionId === id)?.subtest;
      if (sub) c[sub] += 1;
    }
    return c;
  }, [selectedIds, bank, tryout]);

  const filteredBank = useMemo(() => {
    return bank.filter((b) => {
      if (b.subtest !== subtestFilter) return false;
      if (!searchBank.trim()) return true;
      const q = searchBank.toLowerCase();
      return (
        b.questionText.toLowerCase().includes(q) ||
        (b.topic ?? "").toLowerCase().includes(q)
      );
    });
  }, [bank, subtestFilter, searchBank]);

  const toggleQuestion = (qid: string) => {
    if (!isDraft) return;
    setSelectedIds((prev) =>
      prev.includes(qid) ? prev.filter((id) => id !== qid) : [...prev, qid],
    );
  };

  const handleSaveComposition = async () => {
    if (selectedIds.length === 0) {
      toast.error("Pilih minimal 1 soal sebelum menyimpan.");
      return;
    }
    setSavingComposition(true);
    try {
      const res = await fetch(`/api/teacher/tryouts/${tryoutId}/questions`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ questionIds: selectedIds }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        toast.error(data.message || "Gagal menyimpan susunan soal");
        return;
      }
      toast.success("Susunan soal tryout berhasil disimpan!");
      await loadAll();
    } finally {
      setSavingComposition(false);
    }
  };

  const handleAutoCompose = async () => {
    setSavingComposition(true);
    try {
      const res = await fetch(`/api/teacher/tryouts/${tryoutId}/auto-compose`, {
        method: "POST",
        credentials: "include",
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        toast.error(data.message || "Gagal menyusun otomatis");
        return;
      }
      toast.success("Berhasil menyusun 30 TWK, 35 TIU, 45 TKP dari bank soal!");
      await loadAll();
    } finally {
      setSavingComposition(false);
    }
  };

  const handleSubmitToAdmin = async () => {
    const res = await fetch(`/api/teacher/tryouts/${tryoutId}/submit`, {
      method: "POST",
      credentials: "include",
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      toast.error(data.message || "Gagal mengajukan tryout");
      return;
    }
    toast.success("Paket tryout diajukan ke Admin!");
    await loadAll();
  };

  const handleSaveExplanation = async (questionId: string) => {
    setSavingExplanationId(questionId);
    try {
      const res = await fetch(`/api/question-bank/${questionId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ explanation: explanationDrafts[questionId] ?? "" }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        toast.error(data.message || "Gagal menyimpan pembahasan");
        return;
      }
      toast.success("Pembahasan disimpan!");
      await loadAll();
    } finally {
      setSavingExplanationId(null);
    }
  };

  const handleCreateQuestion = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/question-bank", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({
        subtest: newQuestion.subtest,
        topic: newQuestion.topic || undefined,
        questionText: newQuestion.questionText,
        explanation: newQuestion.explanation || undefined,
        options: newQuestion.options.map((o, idx) => ({
          label: o.label,
          text: o.text,
          isCorrect: newQuestion.subtest === "TKP" ? o.weight === 5 : idx === newQuestion.correctIndex,
          weight: newQuestion.subtest === "TKP" ? o.weight : idx === newQuestion.correctIndex ? 5 : 0,
        })),
      }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      toast.error(data.message || "Gagal menambah soal ke bank soal");
      return;
    }
    toast.success("Soal baru ditambahkan ke bank soal!");
    setShowNewQuestionModal(false);
    setNewQuestion({
      subtest: newQuestion.subtest,
      topic: "",
      questionText: "",
      explanation: "",
      correctIndex: 0,
      options: [
        { label: "A", text: "", weight: 5 },
        { label: "B", text: "", weight: 4 },
        { label: "C", text: "", weight: 3 },
        { label: "D", text: "", weight: 2 },
        { label: "E", text: "", weight: 1 },
      ],
    });
    await loadAll();
  };

  if (loading || !tryout) {
    return (
      <TeacherPageLayout title="Memuat Tryout...">
        <div className="h-48 rounded-2xl bg-white border border-slate-200 animate-pulse" />
      </TeacherPageLayout>
    );
  }

  const meta = TRYOUT_STATUS_META[tryout.status];
  const isCompleteSKD = counts.TWK === 30 && counts.TIU === 35 && counts.TKP === 45;

  return (
    <TeacherPageLayout
      title={tryout.title}
      subtitle={`Status: ${meta.label} · ${tryout.access === "PREMIUM" ? "Premium" : "Gratis"} · Durasi ${tryout.durationMinutes} menit`}
      action={
        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/teacher/tryouts"
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-slate-600 hover:bg-slate-50"
          >
            <ArrowLeft size={14} /> Daftar Tryout
          </Link>
          {isDraft && (
            <TeacherButton onClick={handleSubmitToAdmin} disabled={!isCompleteSKD}>
              <Send size={14} /> Ajukan ke Admin
            </TeacherButton>
          )}
        </div>
      }
    >
      {/* Composition Progress */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {[
          { code: "TWK", val: counts.TWK, target: 30 },
          { code: "TIU", val: counts.TIU, target: 35 },
          { code: "TKP", val: counts.TKP, target: 45 },
        ].map((item) => (
          <TeacherCard key={item.code} className="p-4 flex items-center justify-between">
            <div>
              <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">
                Komposisi {item.code}
              </p>
              <p className="text-xl font-black text-[#0B213F] mt-0.5">
                {item.val} <span className="text-xs font-semibold text-slate-400">/ {item.target} soal</span>
              </p>
            </div>
            <span
              className={`rounded-full px-2.5 py-1 text-[10px] font-bold ${
                item.val === item.target
                  ? "bg-emerald-50 text-emerald-700"
                  : "bg-amber-50 text-amber-700"
              }`}
            >
              {item.val === item.target ? "Lengkap" : "Belum Pas"}
            </span>
          </TeacherCard>
        ))}
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-3">
        {[
          { key: "compose", label: "Susun Paket & Bank Soal", icon: <Layers size={14} /> },
          { key: "explanations", label: "Isi Pembahasan", icon: <BookOpenCheck size={14} /> },
          { key: "stats", label: "Statistik Tryout", icon: <BarChart3 size={14} /> },
        ].map((t) => (
          <button
            key={t.key}
            onClick={() => setTab(t.key as any)}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition ${
              tab === t.key
                ? "bg-[#0B213F] text-[#D4AF37]"
                : "bg-white border border-slate-200 text-slate-600 hover:bg-slate-50"
            }`}
          >
            {t.icon}
            {t.label}
          </button>
        ))}
      </div>

      {/* Tab 1: Compose */}
      {tab === "compose" && (
        <div className="space-y-4">
          {!isDraft && (
            <div className="rounded-xl bg-amber-50 border border-amber-200 px-4 py-3 text-xs font-semibold text-amber-800">
              Tryout berstatus <strong>{meta.label}</strong> sehingga terkunci dan tidak dapat diubah oleh pengajar.
            </div>
          )}

          {isDraft && (
            <TeacherCard className="p-4 flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                <TeacherButton variant="ghost" onClick={() => setShowNewQuestionModal(true)}>
                  <Plus size={14} /> Buat Soal ke Bank
                </TeacherButton>
                <TeacherButton variant="ghost" onClick={handleAutoCompose} disabled={savingComposition}>
                  <Sparkles size={14} /> Susun Otomatis (30/35/45)
                </TeacherButton>
              </div>
              <TeacherButton onClick={handleSaveComposition} disabled={savingComposition}>
                <Save size={14} /> {savingComposition ? "Menyimpan..." : `Simpan Paket (${selectedIds.length} Soal)`}
              </TeacherButton>
            </TeacherCard>
          )}

          <TeacherCard className="p-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex gap-1.5">
                {(["TWK", "TIU", "TKP"] as TryoutSubtest[]).map((sub) => (
                  <button
                    key={sub}
                    onClick={() => setSubtestFilter(sub)}
                    className={`rounded-xl px-4 py-2 text-xs font-bold ${
                      subtestFilter === sub
                        ? "bg-[#0B213F] text-[#D4AF37]"
                        : "bg-slate-100 text-slate-600"
                    }`}
                  >
                    {sub} ({counts[sub]})
                  </button>
                ))}
              </div>
              <div className="w-full sm:w-72">
                <TeacherSearch
                  value={searchBank}
                  onChange={setSearchBank}
                  placeholder="Cari soal atau topik..."
                />
              </div>
            </div>

            <div className="space-y-2.5 max-h-[520px] overflow-y-auto pr-1">
              {filteredBank.map((q) => {
                const checked = selectedSet.has(q.id);
                return (
                  <div
                    key={q.id}
                    onClick={() => toggleQuestion(q.id)}
                    className={`rounded-xl border p-4 transition ${
                      isDraft ? "cursor-pointer" : "cursor-default"
                    } ${
                      checked
                        ? "border-[#0B213F] bg-[#0B213F]/5"
                        : "border-slate-200 bg-white hover:bg-slate-50"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="rounded bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-600">
                            {q.subtest}
                          </span>
                          {q.topic && (
                            <span className="text-[11px] font-semibold text-blue-600">{q.topic}</span>
                          )}
                          {q.isSample && (
                            <span className="rounded bg-amber-50 px-2 py-0.5 text-[10px] font-bold text-amber-700">
                              Contoh Seed
                            </span>
                          )}
                        </div>
                        <p className="text-sm font-medium text-slate-800">{q.questionText}</p>
                      </div>

                      <div
                        className={`h-6 w-6 shrink-0 rounded-lg border flex items-center justify-center ${
                          checked
                            ? "bg-[#0B213F] border-[#0B213F] text-[#D4AF37]"
                            : "border-slate-300 bg-white"
                        }`}
                      >
                        {checked && <Check size={14} />}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </TeacherCard>
        </div>
      )}

      {/* Tab 2: Explanations */}
      {tab === "explanations" && (
        <div className="space-y-4">
          {tryout.questions.length === 0 ? (
            <TeacherCard className="p-8 text-center text-sm text-slate-500">
              Belum ada soal dalam paket ini. Susun soal terlebih dahulu di tab pertama.
            </TeacherCard>
          ) : (
            tryout.questions.map((tq) => (
              <TeacherCard key={tq.id} className="p-5 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="rounded-md bg-[#0B213F] px-2.5 py-0.5 text-xs font-black text-[#D4AF37]">
                      #{tq.orderNumber}
                    </span>
                    <span className="rounded-md bg-slate-100 px-2.5 py-0.5 text-xs font-bold text-slate-700">
                      {tq.subtest}
                    </span>
                  </div>
                  {isDraft && (
                    <button
                      onClick={() => handleSaveExplanation(tq.questionId)}
                      disabled={savingExplanationId === tq.questionId}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-[#0B213F] px-3 py-1.5 text-xs font-bold text-[#D4AF37] disabled:opacity-50"
                    >
                      <Save size={12} />
                      {savingExplanationId === tq.questionId ? "Menyimpan..." : "Simpan Pembahasan"}
                    </button>
                  )}
                </div>

                <p className="text-sm font-semibold text-slate-800">{tq.question.questionText}</p>
                <textarea
                  rows={3}
                  disabled={!isDraft}
                  value={explanationDrafts[tq.questionId] ?? ""}
                  onChange={(e) =>
                    setExplanationDrafts((prev) => ({
                      ...prev,
                      [tq.questionId]: e.target.value,
                    }))
                  }
                  placeholder="Tulis pembahasan lengkap agar peserta dapat mempelajarinya setelah tryout ditutup..."
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs text-slate-700 focus:bg-white focus:outline-none disabled:opacity-70"
                />
              </TeacherCard>
            ))
          )}
        </div>
      )}

      {/* Tab 3: Stats */}
      {tab === "stats" && stats && (
        <div className="space-y-5">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <TeacherCard className="p-4">
              <p className="text-[10px] font-bold uppercase text-slate-400">Terdaftar</p>
              <p className="text-2xl font-black text-[#0B213F] mt-1">{stats.registrationsCount}</p>
            </TeacherCard>
            <TeacherCard className="p-4">
              <p className="text-[10px] font-bold uppercase text-slate-400">Selesai Ujian</p>
              <p className="text-2xl font-black text-[#0B213F] mt-1">{stats.finishedCount}</p>
            </TeacherCard>
            <TeacherCard className="p-4">
              <p className="text-[10px] font-bold uppercase text-slate-400">Tingkat Lulus</p>
              <p className="text-2xl font-black text-emerald-600 mt-1">{stats.passRate}%</p>
            </TeacherCard>
            <TeacherCard className="p-4">
              <p className="text-[10px] font-bold uppercase text-slate-400">Rata-rata Total</p>
              <p className="text-2xl font-black text-[#0B213F] mt-1">{stats.averages.total}</p>
            </TeacherCard>
          </div>

          <TeacherCard className="p-5 space-y-3">
            <h3 className="text-sm font-black text-[#0B213F]">Distribusi Skor Peserta</h3>
            <div className="space-y-2">
              {stats.scoreDistribution.map((b) => {
                const pct = stats.finishedCount > 0 ? Math.round((b.count / stats.finishedCount) * 100) : 0;
                return (
                  <div key={b.label} className="flex items-center gap-3 text-xs">
                    <span className="w-24 font-bold text-slate-600">{b.label}</span>
                    <div className="flex-1 h-3 rounded-full bg-slate-100 overflow-hidden">
                      <div className="h-full bg-[#0B213F] rounded-full" style={{ width: `${pct}%` }} />
                    </div>
                    <span className="w-16 text-right font-bold text-slate-700">{b.count} org</span>
                  </div>
                );
              })}
            </div>
          </TeacherCard>
        </div>
      )}

      {/* New Question Modal */}
      {showNewQuestionModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
          <form
            onSubmit={handleCreateQuestion}
            className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-black text-[#0B213F]">Tambah Soal Baru ke Bank Soal</h3>
              <button
                type="button"
                onClick={() => setShowNewQuestionModal(false)}
                className="text-xs font-bold text-slate-400 hover:text-slate-600"
              >
                Tutup
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-bold uppercase text-slate-400 mb-1">Subtes</label>
                <select
                  value={newQuestion.subtest}
                  onChange={(e) =>
                    setNewQuestion({ ...newQuestion, subtest: e.target.value as TryoutSubtest })
                  }
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm bg-white"
                >
                  <option value="TWK">TWK</option>
                  <option value="TIU">TIU</option>
                  <option value="TKP">TKP</option>
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-bold uppercase text-slate-400 mb-1">Topik</label>
                <input
                  value={newQuestion.topic}
                  onChange={(e) => setNewQuestion({ ...newQuestion, topic: e.target.value })}
                  placeholder="Contoh: Pancasila / Deret Angka"
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-bold uppercase text-slate-400 mb-1">Teks Soal *</label>
              <textarea
                required
                rows={3}
                value={newQuestion.questionText}
                onChange={(e) => setNewQuestion({ ...newQuestion, questionText: e.target.value })}
                className="w-full rounded-xl border border-slate-200 p-3 text-sm"
              />
            </div>

            <div className="space-y-2">
              <label className="block text-[11px] font-bold uppercase text-slate-400">
                Opsi Jawaban (A-E) {newQuestion.subtest === "TKP" ? "· Bobot 1-5" : "· Pilih 1 Kunci Benar"}
              </label>
              {newQuestion.options.map((opt, idx) => (
                <div key={opt.label} className="flex items-center gap-2">
                  <span className="w-7 text-xs font-black text-center">{opt.label}.</span>
                  <input
                    required
                    value={opt.text}
                    onChange={(e) => {
                      const next = [...newQuestion.options];
                      next[idx] = { ...next[idx], text: e.target.value };
                      setNewQuestion({ ...newQuestion, options: next });
                    }}
                    placeholder={`Teks opsi ${opt.label}`}
                    className="flex-1 rounded-xl border border-slate-200 px-3 py-2 text-xs"
                  />
                  {newQuestion.subtest === "TKP" ? (
                    <select
                      value={opt.weight}
                      onChange={(e) => {
                        const next = [...newQuestion.options];
                        next[idx] = { ...next[idx], weight: Number(e.target.value) };
                        setNewQuestion({ ...newQuestion, options: next });
                      }}
                      className="rounded-xl border border-slate-200 px-2.5 py-2 text-xs bg-white"
                    >
                      {[1, 2, 3, 4, 5].map((w) => (
                        <option key={w} value={w}>
                          Bobot {w}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <label className="inline-flex items-center gap-1 text-xs font-semibold text-slate-600">
                      <input
                        type="radio"
                        name="correctIdx"
                        checked={newQuestion.correctIndex === idx}
                        onChange={() => setNewQuestion({ ...newQuestion, correctIndex: idx })}
                      />
                      Benar
                    </label>
                  )}
                </div>
              ))}
            </div>

            <div>
              <label className="block text-[11px] font-bold uppercase text-slate-400 mb-1">Pembahasan</label>
              <textarea
                rows={2}
                value={newQuestion.explanation}
                onChange={(e) => setNewQuestion({ ...newQuestion, explanation: e.target.value })}
                className="w-full rounded-xl border border-slate-200 p-3 text-sm"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <TeacherButton variant="ghost" onClick={() => setShowNewQuestionModal(false)}>
                Batal
              </TeacherButton>
              <TeacherButton type="submit">Simpan ke Bank Soal</TeacherButton>
            </div>
          </form>
        </div>
      )}
    </TeacherPageLayout>
  );
}
