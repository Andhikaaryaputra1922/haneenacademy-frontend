"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { toast } from "sonner";
import {
  ArrowLeft,
  Award,
  CheckCircle2,
  Crown,
  Lock,
  ShieldAlert,
  Trophy,
  XCircle,
} from "lucide-react";
import { formatDateTimeWithZone, type TryoutSubtest } from "@/features/tryouts/types";

interface ResultPayload {
  tryout: {
    id: string;
    title: string;
    status: string;
    access: string;
    closeAt: string | null;
  };
  attempt: {
    id: string;
    status: string;
    startedAt: string;
    submittedAt: string | null;
  };
  result: {
    scoreTwk: number;
    scoreTiu: number;
    scoreTkp: number;
    scoreTotal: number;
    passingTwk: number;
    passingTiu: number;
    passingTkp: number;
    passed: boolean;
    correctTwk: number;
    correctTiu: number;
    recalculatedAt: string | null;
  };
  isPremiumUser: boolean;
  ranking: {
    rank: number;
    percentile: number;
  } | null;
  leaderboard: Array<{
    rank: number;
    percentile: number;
    name: string;
    scoreTotal: number;
    scoreTwk: number;
    scoreTiu: number;
    scoreTkp: number;
    isCurrentUser: boolean;
  }>;
  rankingLockedReason: string | null;
  pembahasanUnlocked: boolean;
  review: Array<{
    number: number;
    questionId: string;
    subtest: TryoutSubtest;
    topic: string | null;
    questionText: string;
    explanation: string | null;
    selectedOptionId: string | null;
    options: Array<{
      id: string;
      label: string;
      text: string;
      isCorrect: boolean;
      weight: number;
    }>;
  }>;
}

export default function StudentTryoutResultPage() {
  const params = useParams<{ id: string }>();
  const tryoutId = params.id;

  const [loading, setLoading] = useState(true);
  const [data, setData] = useState<ResultPayload | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [reviewFilter, setReviewFilter] = useState<"ALL" | TryoutSubtest>("ALL");

  useEffect(() => {
    fetch(`/api/tryouts/${tryoutId}/result`, { credentials: "include", cache: "no-store" })
      .then(async (res) => {
        const json = await res.json().catch(() => ({}));
        if (!res.ok) {
          throw new Error(json.message || "Gagal memuat hasil tryout");
        }
        setData(json);
      })
      .catch((err: any) => {
        setErrorMsg(err.message);
        toast.error(err.message);
      })
      .finally(() => setLoading(false));
  }, [tryoutId]);

  const filteredReview = useMemo(() => {
    if (!data?.review) return [];
    if (reviewFilter === "ALL") return data.review;
    return data.review.filter((r) => r.subtest === reviewFilter);
  }, [data, reviewFilter]);

  if (loading) {
    return (
      <main className="min-h-screen bg-[#F8FAFC] p-8 flex items-center justify-center">
        <p className="text-sm font-semibold text-slate-500">Memuat hasil tryout...</p>
      </main>
    );
  }

  if (!data || errorMsg) {
    return (
      <main className="min-h-screen bg-[#F8FAFC] p-8">
        <div className="mx-auto max-w-3xl bg-white rounded-2xl border border-slate-200 p-8 text-center space-y-4">
          <p className="text-sm font-bold text-rose-600">{errorMsg || "Hasil belum tersedia."}</p>
          <Link
            href="/student/tryouts"
            className="inline-flex items-center gap-2 rounded-xl bg-[#0B213F] px-4 py-2 text-xs font-bold text-[#D4AF37]"
          >
            <ArrowLeft size={14} /> Kembali ke Daftar Tryout
          </Link>
        </div>
      </main>
    );
  }

  const { result, tryout } = data;
  const subtests = [
    {
      code: "TWK",
      title: "Tes Wawasan Kebangsaan",
      score: result.scoreTwk,
      passing: result.passingTwk,
      max: 150,
      extra: `${result.correctTwk} jawaban benar`,
    },
    {
      code: "TIU",
      title: "Tes Intelegensia Umum",
      score: result.scoreTiu,
      passing: result.passingTiu,
      max: 175,
      extra: `${result.correctTiu} jawaban benar`,
    },
    {
      code: "TKP",
      title: "Tes Karakteristik Pribadi",
      score: result.scoreTkp,
      passing: result.passingTkp,
      max: 225,
      extra: "Skor akumulasi bobot 1-5",
    },
  ];

  return (
    <main className="min-h-screen bg-[#F8FAFC] pb-20">
      <div className="mx-auto max-w-6xl px-6 md:px-10 py-8 space-y-6">
        <Link
          href="/student/tryouts"
          className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-500 hover:text-[#0B213F]"
        >
          <ArrowLeft size={14} /> Kembali ke Daftar Tryout
        </Link>

        {/* Hero Summary */}
        <section className="rounded-3xl bg-[#0B213F] text-[#D4AF37] p-6 md:p-8 shadow-lg flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2">
            <p className="text-[10px] font-black uppercase tracking-[0.25em] text-[#D4AF37]">
              Laporan Hasil SKD CPNS
            </p>
            <h1 className="text-2xl md:text-3xl font-black">{tryout.title}</h1>
            <p className="text-xs text-white/70">
              Dikumpulkan pada {formatDateTimeWithZone(data.attempt.submittedAt)}
              {result.recalculatedAt ? " · Telah dihitung ulang admin" : ""}
            </p>
            <div className="pt-2">
              {result.passed ? (
                <span className="inline-flex items-center gap-2 rounded-full bg-emerald-500/20 border border-emerald-400/40 px-4 py-1.5 text-xs font-black text-emerald-300">
                  <CheckCircle2 size={15} />
                  LULUS PASSING GRADE SKD
                </span>
              ) : (
                <span className="inline-flex items-center gap-2 rounded-full bg-rose-500/20 border border-rose-400/40 px-4 py-1.5 text-xs font-black text-rose-300">
                  <XCircle size={15} />
                  BELUM MEMENUHI PASSING GRADE
                </span>
              )}
            </div>
          </div>

          <div className="rounded-2xl bg-white/10 border border-white/15 px-7 py-5 text-center shrink-0">
            <p className="text-[11px] font-bold uppercase tracking-widest text-white/70">
              Skor Total
            </p>
            <p className="text-4xl md:text-5xl font-black text-[#D4AF37] tabular-nums mt-1">
              {result.scoreTotal}
            </p>
            <p className="text-xs text-white/60 mt-1">dari maksimum 550</p>
          </div>
        </section>

        {/* Subtest Cards */}
        <section className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {subtests.map((sub) => {
            const passedSub = sub.score >= sub.passing;
            const pct = Math.min(100, Math.round((sub.score / sub.max) * 100));
            return (
              <div
                key={sub.code}
                className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-3"
              >
                <div className="flex items-center justify-between">
                  <span className="rounded-lg bg-[#0B213F]/5 px-2.5 py-1 text-xs font-black text-[#0B213F]">
                    {sub.code}
                  </span>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                      passedSub ? "bg-emerald-50 text-emerald-700" : "bg-rose-50 text-rose-700"
                    }`}
                  >
                    {passedSub ? "Lulus" : "Belum Lulus"}
                  </span>
                </div>
                <div>
                  <p className="text-xs font-semibold text-slate-500">{sub.title}</p>
                  <div className="flex items-baseline gap-2 mt-1">
                    <span className="text-3xl font-black text-[#0B213F] tabular-nums">
                      {sub.score}
                    </span>
                    <span className="text-xs text-slate-400">
                      / {sub.max} (Min. {sub.passing})
                    </span>
                  </div>
                </div>
                <div className="h-2 w-full rounded-full bg-slate-100 overflow-hidden">
                  <div
                    className={`h-full rounded-full ${passedSub ? "bg-emerald-500" : "bg-rose-500"}`}
                    style={{ width: `${pct}%` }}
                  />
                </div>
                <p className="text-[11px] text-slate-400">{sub.extra}</p>
              </div>
            );
          })}
        </section>

        {/* Ranking & Persentil */}
        <section className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Trophy size={18} className="text-[#D4AF37]" />
              <h2 className="text-base font-black text-[#0B213F]">Peringkat & Persentil Nasional</h2>
            </div>
            {data.isPremiumUser && data.ranking && (
              <div className="flex items-center gap-2">
                <span className="rounded-xl bg-[#0B213F] px-3 py-1.5 text-xs font-black text-[#D4AF37]">
                  Peringkat #{data.ranking.rank}
                </span>
                <span className="rounded-xl bg-amber-50 border border-amber-200 px-3 py-1.5 text-xs font-bold text-amber-800">
                  Persentil {data.ranking.percentile}%
                </span>
              </div>
            )}
          </div>

          {!data.isPremiumUser ? (
            <div className="rounded-xl bg-amber-50 border border-amber-200 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-start gap-3">
                <Lock size={18} className="text-amber-700 shrink-0 mt-0.5" />
                <div>
                  <p className="text-sm font-bold text-amber-900">Ranking Terkunci untuk Paket Gratis</p>
                  <p className="text-xs text-amber-800 mt-0.5">{data.rankingLockedReason}</p>
                </div>
              </div>
              <Link
                href="/student/packages"
                className="shrink-0 inline-flex items-center gap-1.5 rounded-xl bg-[#0B213F] px-4 py-2 text-xs font-bold text-[#D4AF37]"
              >
                <Crown size={14} /> Upgrade ke Premium
              </Link>
            </div>
          ) : data.leaderboard.length === 0 ? (
            <p className="text-xs text-slate-500">Belum ada data peringkat peserta.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-100 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    <th className="py-2.5 px-3">Rank</th>
                    <th className="py-2.5 px-3">Peserta</th>
                    <th className="py-2.5 px-3">TWK</th>
                    <th className="py-2.5 px-3">TIU</th>
                    <th className="py-2.5 px-3">TKP</th>
                    <th className="py-2.5 px-3">Total</th>
                    <th className="py-2.5 px-3">Persentil</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {data.leaderboard.map((row) => (
                    <tr
                      key={`${row.rank}-${row.name}`}
                      className={row.isCurrentUser ? "bg-amber-50/70 font-bold" : ""}
                    >
                      <td className="py-2.5 px-3 font-black text-[#0B213F]">#{row.rank}</td>
                      <td className="py-2.5 px-3">
                        {row.name} {row.isCurrentUser ? "(Anda)" : ""}
                      </td>
                      <td className="py-2.5 px-3">{row.scoreTwk}</td>
                      <td className="py-2.5 px-3">{row.scoreTiu}</td>
                      <td className="py-2.5 px-3">{row.scoreTkp}</td>
                      <td className="py-2.5 px-3 font-black text-[#0B213F]">{row.scoreTotal}</td>
                      <td className="py-2.5 px-3">{row.percentile}%</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* Pembahasan */}
        <section className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Award size={18} className="text-[#0B213F]" />
              <h2 className="text-base font-black text-[#0B213F]">Kunci Jawaban & Pembahasan</h2>
            </div>

            {data.pembahasanUnlocked && (
              <div className="flex gap-1.5">
                {(["ALL", "TWK", "TIU", "TKP"] as const).map((f) => (
                  <button
                    key={f}
                    onClick={() => setReviewFilter(f)}
                    className={`rounded-lg px-3 py-1.5 text-xs font-bold ${
                      reviewFilter === f
                        ? "bg-[#0B213F] text-[#D4AF37]"
                        : "bg-slate-100 text-slate-600"
                    }`}
                  >
                    {f === "ALL" ? "Semua" : f}
                  </button>
                ))}
              </div>
            )}
          </div>

          {!data.pembahasanUnlocked ? (
            <div className="rounded-xl bg-slate-50 border border-slate-200 p-5 flex items-start gap-3">
              <ShieldAlert size={18} className="text-slate-500 shrink-0 mt-0.5" />
              <div>
                <p className="text-sm font-bold text-slate-700">Pembahasan Belum Dibuka</p>
                <p className="text-xs text-slate-500 mt-0.5">
                  Demi menjaga integritas ujian, kunci jawaban dan pembahasan baru terbuka setelah jadwal tryout ditutup ({formatDateTimeWithZone(tryout.closeAt)}).
                </p>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              {filteredReview.map((item) => (
                <div
                  key={item.questionId}
                  className="rounded-2xl border border-slate-200 p-5 space-y-3"
                >
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-md bg-[#0B213F] px-2.5 py-0.5 text-xs font-black text-[#D4AF37]">
                      No. {item.number}
                    </span>
                    <span className="rounded-md bg-slate-100 px-2.5 py-0.5 text-xs font-bold text-slate-700">
                      {item.subtest}
                    </span>
                    {item.topic && (
                      <span className="text-xs font-semibold text-slate-400">· {item.topic}</span>
                    )}
                  </div>

                  <p className="text-sm font-semibold text-slate-800 whitespace-pre-line">
                    {item.questionText}
                  </p>

                  <div className="space-y-1.5">
                    {item.options.map((opt) => {
                      const isChosen = item.selectedOptionId === opt.id;
                      const isBest =
                        item.subtest === "TKP" ? opt.weight === 5 : opt.isCorrect;

                      let rowStyle = "border-slate-200 bg-white text-slate-700";
                      if (isBest) {
                        rowStyle = "border-emerald-300 bg-emerald-50 text-emerald-900 font-semibold";
                      } else if (isChosen) {
                        rowStyle = "border-rose-300 bg-rose-50 text-rose-900";
                      }

                      return (
                        <div
                          key={opt.id}
                          className={`rounded-xl border px-3.5 py-2.5 text-xs flex items-center justify-between gap-3 ${rowStyle}`}
                        >
                          <span>
                            <strong className="mr-2">{opt.label}.</strong>
                            {opt.text}
                          </span>
                          <span className="shrink-0 flex items-center gap-2 font-bold">
                            {isChosen && (
                              <span className="rounded bg-slate-800 text-white px-2 py-0.5 text-[10px]">
                                Pilihan Anda
                              </span>
                            )}
                            {item.subtest === "TKP" ? (
                              <span className="rounded bg-white/80 border border-current/20 px-2 py-0.5 text-[10px]">
                                Bobot {opt.weight}
                              </span>
                            ) : isBest ? (
                              <span className="text-emerald-700">Kunci Benar (+5)</span>
                            ) : null}
                          </span>
                        </div>
                      );
                    })}
                  </div>

                  <div className="rounded-xl bg-slate-50 border border-slate-200 p-3.5 text-xs text-slate-700">
                    <p className="font-bold text-[#0B213F] mb-1">Pembahasan:</p>
                    <p className="leading-relaxed">
                      {item.explanation || "Belum ada catatan pembahasan untuk soal ini."}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
