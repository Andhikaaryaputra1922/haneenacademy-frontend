"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  AlertTriangle,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  CloudCheck,
  Flag,
  Loader2,
  Send,
} from "lucide-react";
import { formatCountdown, SUBTEST_LABELS, type TryoutSubtest } from "@/features/tryouts/types";

interface ExamQuestion {
  number: number;
  questionId: string;
  subtest: TryoutSubtest;
  topic: string | null;
  questionText: string;
  options: Array<{ id: string; label: string; text: string }>;
  selectedOptionId: string | null;
  isDoubtful: boolean;
}

type SaveState = "idle" | "saving" | "saved" | "error";

export default function StudentTryoutExamPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const tryoutId = params.id;

  const [loading, setLoading] = useState(true);
  const [title, setTitle] = useState("Tryout SKD CPNS");
  const [questions, setQuestions] = useState<ExamQuestion[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [remainingSeconds, setRemainingSeconds] = useState<number | null>(null);
  const [saveState, setSaveState] = useState<SaveState>("idle");
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [subtestFilter, setSubtestFilter] = useState<"ALL" | TryoutSubtest>("ALL");
  const autoSubmitTriggered = useRef(false);

  const loadAttempt = useCallback(async () => {
    try {
      const res = await fetch(`/api/tryouts/${tryoutId}/attempt`, {
        credentials: "include",
        cache: "no-store",
      });
      const data = await res.json().catch(() => ({}));
      if (res.status === 409) {
        toast.info(data.message || "Ujian telah selesai.");
        router.replace(`/student/tryouts/${tryoutId}/result`);
        return;
      }
      if (!res.ok) {
        toast.error(data.message || "Gagal membuka sesi ujian.");
        router.replace("/student/tryouts");
        return;
      }
      setTitle(data.tryout?.title ?? "Tryout SKD CPNS");
      setQuestions(data.questions ?? []);
      setRemainingSeconds(data.attempt?.remainingSeconds ?? 0);
    } catch {
      toast.error("Koneksi ke server terputus.");
    } finally {
      setLoading(false);
    }
  }, [tryoutId, router]);

  useEffect(() => {
    loadAttempt();
  }, [loadAttempt]);

  const handleSubmitExam = useCallback(
    async (isAuto = false) => {
      if (submitting) return;
      setSubmitting(true);
      try {
        const res = await fetch(`/api/tryouts/${tryoutId}/attempt/submit`, {
          method: "POST",
          credentials: "include",
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          toast.error(data.message || "Gagal mengumpulkan jawaban.");
          return;
        }
        toast.success(
          isAuto ? "Waktu habis. Jawaban Anda dikumpulkan otomatis." : "Jawaban berhasil dikumpulkan!",
        );
        router.replace(`/student/tryouts/${tryoutId}/result`);
      } finally {
        setSubmitting(false);
        setShowConfirmModal(false);
      }
    },
    [submitting, tryoutId, router],
  );

  // Countdown tick based on server remainingSeconds
  useEffect(() => {
    if (remainingSeconds === null) return;
    if (remainingSeconds <= 0) {
      if (!autoSubmitTriggered.current && questions.length > 0) {
        autoSubmitTriggered.current = true;
        void handleSubmitExam(true);
      }
      return;
    }

    const timer = setInterval(() => {
      setRemainingSeconds((prev) => {
        if (prev === null) return null;
        if (prev <= 1) return 0;
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [remainingSeconds, questions.length, handleSubmitExam]);

  const persistAnswer = async (
    questionId: string,
    payload: { selectedOptionId?: string | null; isDoubtful?: boolean },
  ) => {
    setSaveState("saving");
    try {
      const res = await fetch(`/api/tryouts/${tryoutId}/attempt/answer`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ questionId, ...payload }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.status === 409) {
        toast.info(data.message || "Ujian telah selesai.");
        router.replace(`/student/tryouts/${tryoutId}/result`);
        return;
      }
      if (!res.ok) {
        setSaveState("error");
        toast.error(data.message || "Gagal menyimpan jawaban.");
        return;
      }
      if (typeof data.remainingSeconds === "number") {
        setRemainingSeconds(data.remainingSeconds);
      }
      setSaveState("saved");
    } catch {
      setSaveState("error");
    }
  };

  const currentQuestion = questions[currentIndex];

  const handleSelectOption = (optionId: string) => {
    if (!currentQuestion) return;
    const nextSelected = currentQuestion.selectedOptionId === optionId ? null : optionId;
    setQuestions((prev) =>
      prev.map((q) =>
        q.questionId === currentQuestion.questionId ? { ...q, selectedOptionId: nextSelected } : q,
      ),
    );
    void persistAnswer(currentQuestion.questionId, { selectedOptionId: nextSelected });
  };

  const handleToggleDoubtful = () => {
    if (!currentQuestion) return;
    const nextDoubtful = !currentQuestion.isDoubtful;
    setQuestions((prev) =>
      prev.map((q) =>
        q.questionId === currentQuestion.questionId ? { ...q, isDoubtful: nextDoubtful } : q,
      ),
    );
    void persistAnswer(currentQuestion.questionId, { isDoubtful: nextDoubtful });
  };

  const stats = useMemo(() => {
    let answered = 0;
    let doubtful = 0;
    for (const q of questions) {
      if (q.isDoubtful) doubtful += 1;
      if (q.selectedOptionId) answered += 1;
    }
    return {
      total: questions.length,
      answered,
      doubtful,
      unanswered: questions.length - answered,
    };
  }, [questions]);

  const visibleNavItems = useMemo(() => {
    return questions
      .map((q, idx) => ({ ...q, idx }))
      .filter((q) => (subtestFilter === "ALL" ? true : q.subtest === subtestFilter));
  }, [questions, subtestFilter]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F8FAFC]">
        <div className="text-center space-y-3">
          <Loader2 size={28} className="mx-auto animate-spin text-[#0B213F]" />
          <p className="text-sm font-semibold text-slate-600">Memuat soal tryout dari server...</p>
        </div>
      </div>
    );
  }

  if (!currentQuestion) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F8FAFC] p-6">
        <p className="text-sm font-semibold text-slate-500">Soal tidak tersedia.</p>
      </div>
    );
  }

  const isTimeLow = (remainingSeconds ?? 0) <= 300;

  return (
    <main className="min-h-screen bg-[#F8FAFC] pb-16">
      {/* Top Exam Bar */}
      <div className="sticky top-0 z-30 bg-[#0B213F] text-[#D4AF37] border-b border-white/10 shadow-md">
        <div className="mx-auto max-w-7xl px-4 md:px-8 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-[10px] font-bold uppercase tracking-widest text-[#D4AF37]">
              Ujian CAT SKD CPNS
            </p>
            <h1 className="text-sm md:text-base font-bold truncate">{title}</h1>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {/* Save status */}
            <div className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-[11px] font-semibold">
              {saveState === "saving" ? (
                <>
                  <Loader2 size={12} className="animate-spin text-[#D4AF37]" />
                  <span>Menyimpan...</span>
                </>
              ) : saveState === "error" ? (
                <>
                  <AlertTriangle size={12} className="text-rose-400" />
                  <span className="text-rose-300">Gagal simpan otomatis</span>
                </>
              ) : (
                <>
                  <CloudCheck size={13} className="text-emerald-400" />
                  <span className="text-white/90">
                    {saveState === "saved" ? "Tersimpan otomatis" : "Simpan otomatis aktif"}
                  </span>
                </>
              )}
            </div>

            {/* Countdown Timer */}
            <div
              className={`inline-flex items-center gap-2 rounded-xl px-3.5 py-1.5 text-sm font-black tabular-nums ${
                isTimeLow ? "bg-rose-500 text-white animate-pulse" : "bg-white text-[#0B213F]"
              }`}
            >
              <Clock size={15} />
              <span>{formatCountdown(remainingSeconds ?? 0)}</span>
            </div>

            <button
              onClick={() => setShowConfirmModal(true)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#D4AF37] px-4 py-1.5 text-xs font-black text-[#0B213F] hover:opacity-90 transition"
            >
              <Send size={13} />
              Kumpulkan
            </button>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="mx-auto max-w-7xl px-4 md:px-8 py-6 grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Question Card */}
        <section className="lg:col-span-8 space-y-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 md:p-8 space-y-6">
            {/* Meta */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-lg bg-[#0B213F] px-3 py-1 text-xs font-black text-[#D4AF37]">
                  Soal No. {currentQuestion.number} / {questions.length}
                </span>
                <span className="rounded-lg bg-slate-100 px-3 py-1 text-xs font-bold text-slate-700">
                  {SUBTEST_LABELS[currentQuestion.subtest]}
                </span>
                {currentQuestion.topic && (
                  <span className="rounded-lg bg-blue-50 px-2.5 py-1 text-[11px] font-semibold text-blue-700">
                    {currentQuestion.topic}
                  </span>
                )}
              </div>

              <button
                type="button"
                onClick={handleToggleDoubtful}
                className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold border transition ${
                  currentQuestion.isDoubtful
                    ? "bg-amber-400 text-[#0B213F] border-amber-500"
                    : "bg-white text-slate-600 border-slate-200 hover:bg-amber-50"
                }`}
              >
                <Flag size={13} />
                {currentQuestion.isDoubtful ? "Ditandai Ragu" : "Tandai Ragu"}
              </button>
            </div>

            {/* Question Text */}
            <p className="text-base md:text-[17px] leading-relaxed font-medium text-slate-800 whitespace-pre-line">
              {currentQuestion.questionText}
            </p>

            {/* Options */}
            <div className="space-y-2.5">
              {currentQuestion.options.map((opt) => {
                const selected = currentQuestion.selectedOptionId === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => handleSelectOption(opt.id)}
                    className={`w-full text-left flex items-start gap-3.5 rounded-xl border p-4 transition-all ${
                      selected
                        ? "border-[#0B213F] bg-[#0B213F]/5 ring-2 ring-[#0B213F]/15"
                        : "border-slate-200 bg-white hover:bg-slate-50"
                    }`}
                  >
                    <span
                      className={`h-7 w-7 shrink-0 rounded-lg flex items-center justify-center text-xs font-black transition ${
                        selected
                          ? "bg-[#0B213F] text-[#D4AF37]"
                          : "bg-slate-100 text-slate-600"
                      }`}
                    >
                      {opt.label}
                    </span>
                    <span className="text-sm leading-relaxed text-slate-800 pt-0.5">{opt.text}</span>
                  </button>
                );
              })}
            </div>

            {/* Prev / Next Footer */}
            <div className="flex items-center justify-between pt-4 border-t border-slate-100">
              <button
                type="button"
                disabled={currentIndex === 0}
                onClick={() => setCurrentIndex((i) => Math.max(0, i - 1))}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-bold text-slate-700 hover:bg-slate-50 disabled:opacity-40"
              >
                <ChevronLeft size={15} />
                Sebelumnya
              </button>

              {currentIndex < questions.length - 1 ? (
                <button
                  type="button"
                  onClick={() => setCurrentIndex((i) => Math.min(questions.length - 1, i + 1))}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#0B213F] px-5 py-2.5 text-xs font-bold text-[#D4AF37] hover:opacity-90"
                >
                  Selanjutnya
                  <ChevronRight size={15} />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setShowConfirmModal(true)}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-5 py-2.5 text-xs font-bold text-white hover:bg-emerald-700"
                >
                  <CheckCircle2 size={15} />
                  Selesai & Kumpulkan
                </button>
              )}
            </div>
          </div>
        </section>

        {/* Navigation Grid */}
        <aside className="lg:col-span-4 space-y-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 space-y-4 sticky top-20">
            <div>
              <h2 className="text-sm font-black text-[#0B213F] uppercase tracking-wider">
                Navigasi Nomor Soal
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                Klik nomor untuk langsung berpindah soal.
              </p>
            </div>

            {/* Summary Badges */}
            <div className="grid grid-cols-3 gap-2 text-center text-[11px]">
              <div className="rounded-xl bg-emerald-50 border border-emerald-200 py-2 px-1">
                <p className="font-black text-emerald-700 text-sm">{stats.answered}</p>
                <p className="text-emerald-700 font-semibold">Dijawab</p>
              </div>
              <div className="rounded-xl bg-amber-50 border border-amber-200 py-2 px-1">
                <p className="font-black text-amber-700 text-sm">{stats.doubtful}</p>
                <p className="text-amber-700 font-semibold">Ragu</p>
              </div>
              <div className="rounded-xl bg-slate-50 border border-slate-200 py-2 px-1">
                <p className="font-black text-slate-600 text-sm">{stats.unanswered}</p>
                <p className="text-slate-500 font-semibold">Kosong</p>
              </div>
            </div>

            {/* Subtest filter */}
            <div className="grid grid-cols-4 gap-1.5">
              {(["ALL", "TWK", "TIU", "TKP"] as const).map((sub) => (
                <button
                  key={sub}
                  type="button"
                  onClick={() => setSubtestFilter(sub)}
                  className={`rounded-lg py-1.5 text-[11px] font-bold transition ${
                    subtestFilter === sub
                      ? "bg-[#0B213F] text-[#D4AF37]"
                      : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                  }`}
                >
                  {sub === "ALL" ? "Semua" : sub}
                </button>
              ))}
            </div>

            {/* Number grid */}
            <div className="grid grid-cols-6 sm:grid-cols-8 lg:grid-cols-5 gap-2 max-h-[360px] overflow-y-auto pr-1">
              {visibleNavItems.map((item) => {
                const isCurrent = item.idx === currentIndex;
                let colorClass = "bg-slate-100 text-slate-600 border-slate-200";
                if (item.isDoubtful) {
                  colorClass = "bg-amber-400 text-[#0B213F] border-amber-500";
                } else if (item.selectedOptionId) {
                  colorClass = "bg-emerald-600 text-white border-emerald-700";
                }
                return (
                  <button
                    key={item.questionId}
                    type="button"
                    onClick={() => setCurrentIndex(item.idx)}
                    className={`h-9 rounded-lg border text-xs font-black transition ${colorClass} ${
                      isCurrent ? "ring-2 ring-offset-2 ring-[#0B213F]" : ""
                    }`}
                  >
                    {item.number}
                  </button>
                );
              })}
            </div>

            <div className="pt-2 border-t border-slate-100 text-[11px] text-slate-500 flex flex-wrap gap-3">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-3 w-3 rounded bg-emerald-600 inline-block" /> Dijawab
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-3 w-3 rounded bg-amber-400 inline-block" /> Ragu
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-3 w-3 rounded bg-slate-200 inline-block" /> Belum Dijawab
              </span>
            </div>
          </div>
        </aside>
      </div>

      {/* Confirmation Modal */}
      {showConfirmModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl space-y-4">
            <h3 className="text-lg font-black text-[#0B213F]">Konfirmasi Kumpulkan Tryout</h3>
            <p className="text-sm text-slate-600">
              Setelah dikumpulkan, jawaban terkunci dan Anda tidak dapat mengubahnya kembali.
            </p>
            <div className="rounded-xl bg-slate-50 border border-slate-200 p-4 space-y-2 text-xs">
              <div className="flex justify-between">
                <span className="text-slate-500">Total Soal</span>
                <span className="font-bold text-slate-800">{stats.total} soal</span>
              </div>
              <div className="flex justify-between">
                <span className="text-emerald-700">Sudah Dijawab</span>
                <span className="font-bold text-emerald-700">{stats.answered} soal</span>
              </div>
              <div className="flex justify-between">
                <span className="text-amber-700">Ditandai Ragu</span>
                <span className="font-bold text-amber-700">{stats.doubtful} soal</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Belum Dijawab</span>
                <span className="font-bold text-rose-600">{stats.unanswered} soal</span>
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowConfirmModal(false)}
                disabled={submitting}
                className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-50"
              >
                Kembali ke Ujian
              </button>
              <button
                type="button"
                onClick={() => handleSubmitExam(false)}
                disabled={submitting}
                className="rounded-xl bg-[#0B213F] px-5 py-2 text-xs font-bold text-[#D4AF37] hover:opacity-90 disabled:opacity-50"
              >
                {submitting ? "Mengumpulkan..." : "Ya, Kumpulkan Sekarang"}
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
