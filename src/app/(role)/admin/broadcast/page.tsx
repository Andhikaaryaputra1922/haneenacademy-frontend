"use client";

import React, { useState, useEffect, useCallback } from "react";
import { Bell, Send, Mail, MessageSquare, ListFilter, Users, History, AlertCircle } from "lucide-react";
import { Toast } from "@/shared/components/ui/PremiumFeedback";
import AdminPageLayout, {
  AdminButton, AdminCard, AdminInput, AdminSelect, AdminTextarea, AdminTable
} from "@/features/users/components/layouts/AdminPageLayout";

interface Recipient {
  name: string;
  email: string;
  phone: string;
}

interface NotificationHistory {
  id: string;
  title: string;
  body: string;
  channel: string;
  createdAt: string;
  user: {
    name: string | null;
    email: string;
  };
}

export default function AdminBroadcastPage() {
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [channel, setChannel] = useState<"IN_APP" | "EMAIL" | "WHATSAPP">("IN_APP");
  
  const [students, setStudents] = useState<Recipient[]>([]);
  const [history, setHistory] = useState<NotificationHistory[]>([]);
  const [loadingStudents, setLoadingStudents] = useState(true);
  const [loadingHistory, setLoadingHistory] = useState(true);
  const [sending, setSending] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: "success" | "error" | "info" } | null>(null);

  // ── Fetch Registered Students ──
  const fetchStudents = useCallback(async () => {
    setLoadingStudents(true);
    try {
      const res = await fetch("/api/admin/users?role=STUDENT", { credentials: "include" });
      if (res.ok) {
        const data = await res.json();
        const mapped = (data.users ?? []).map((u: any) => ({
          name: u.name || "Siswa Haneen",
          email: u.email,
          phone: u.phone || "—"
        }));
        setStudents(mapped);
      }
    } catch (err) {
      console.error("Gagal memuat siswa:", err);
    } finally {
      setLoadingStudents(false);
    }
  }, []);

  // ── Fetch Broadcast History ──
  const fetchHistory = useCallback(async () => {
    setLoadingHistory(true);
    try {
      const res = await fetch("/api-local/admin/broadcast", { credentials: "include" });
      if (res.ok) {
        const data = await res.json();
        setHistory(data.notifications ?? []);
      }
    } catch (err) {
      console.error("Gagal memuat riwayat:", err);
    } finally {
      setLoadingHistory(false);
    }
  }, []);

  useEffect(() => {
    fetchStudents();
    fetchHistory();
  }, [fetchStudents, fetchHistory]);

  // ── Handle Submit ──
  const handleBroadcast = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !body.trim()) {
      setToast({ message: "Judul dan pesan tidak boleh kosong!", type: "error" });
      return;
    }

    setSending(true);
    try {
      const res = await fetch("/api-local/admin/broadcast", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title, body, channel }),
        credentials: "include"
      });

      const data = await res.json();
      if (res.ok) {
        setToast({ message: data.message || "Pesan broadcast berhasil dikirim!", type: "success" });
        setTitle("");
        setBody("");
        fetchHistory(); // Refresh history
      } else {
        setToast({ message: data.message || "Gagal mengirim broadcast", type: "error" });
      }
    } catch (err) {
      setToast({ message: "Terjadi kesalahan jaringan", type: "error" });
    } finally {
      setSending(false);
    }
  };

  const fmtDate = (d: string) =>
    new Date(d).toLocaleString("id-ID", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });

  return (
    <AdminPageLayout
      title="Broadcast Notifikasi"
      subtitle="Kirim pengumuman, info penting, atau promo ke seluruh siswa terdaftar."
    >
      {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Form panel */}
        <div className="lg:col-span-2 space-y-6">
          <AdminCard className="p-6">
            <h2 className="text-sm font-bold text-slate-800 flex items-center gap-2 mb-4">
              <Send size={15} className="text-[#D4AF37]" /> Buat Pengumuman Baru
            </h2>

            <form onSubmit={handleBroadcast} className="space-y-4">
              <AdminInput
                label="Judul Notifikasi / Promo"
                placeholder="Contoh: Promo Diskon 50% Ramadan Ceria!"
                required
                value={title}
                onChange={e => setTitle(e.target.value)}
              />

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <AdminSelect
                  label="Saluran Pengiriman (Channel)"
                  value={channel}
                  onChange={e => setChannel(e.target.value as any)}
                >
                  <option value="IN_APP">Notifikasi Aplikasi (In-App)</option>
                  <option value="EMAIL">Email Massal (Direct Mail)</option>
                  <option value="WHATSAPP">WhatsApp Broadcast (No HP)</option>
                </AdminSelect>

                <div className="flex flex-col justify-end">
                  <div className="rounded-lg bg-[#0B213F]/5 border border-[#0B213F]/10 p-3 text-[11px] text-slate-500 leading-relaxed flex items-start gap-2">
                    <AlertCircle size={14} className="text-[#0B213F] shrink-0 mt-0.5" />
                    <span>
                      {channel === "IN_APP" && "Pesan akan masuk ke dasbor siswa dan memicu lonceng notifikasi."}
                      {channel === "EMAIL" && `Pesan akan dikirimkan ke email terdaftar dari ${students.length} siswa.`}
                      {channel === "WHATSAPP" && `Pesan akan dibroadcast ke nomor HP terdaftar (${students.filter(s => s.phone !== "—").length} nomor siswa aktif).`}
                    </span>
                  </div>
                </div>
              </div>

              <AdminTextarea
                label="Isi Pesan"
                placeholder="Tulis detail promo atau pengumuman Anda di sini..."
                required
                rows={5}
                value={body}
                onChange={e => setBody(e.target.value)}
              />

              <div className="flex justify-end pt-2">
                <AdminButton type="submit" loading={sending} className="flex items-center gap-2">
                  <Send size={14} /> Broadcast Sekarang
                </AdminButton>
              </div>
            </form>
          </AdminCard>

          {/* History */}
          <section className="space-y-3">
            <h2 className="text-xs font-bold text-slate-400 uppercase tracking-widest flex items-center gap-2">
              <History size={13} /> Riwayat Broadcast Terakhir
            </h2>

            <AdminTable
              headers={["Waktu & Judul", "Saluran", "Penerima", "Isi Pesan"]}
              loading={loadingHistory}
              empty={!loadingHistory && history.length === 0}
            >
              {history.map(h => (
                <tr key={h.id} className="hover:bg-slate-50/50 transition-colors">
                  <td className="px-5 py-4">
                    <p className="text-[12px] font-bold text-slate-800">{h.title}</p>
                    <p className="text-[10px] text-slate-400 mt-0.5">{fmtDate(h.createdAt)}</p>
                  </td>
                  <td className="px-5 py-4">
                    <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[9px] font-semibold ${
                      h.channel === "EMAIL" ? "bg-blue-50 text-blue-600" :
                      h.channel === "WHATSAPP" ? "bg-emerald-50 text-emerald-600" :
                      "bg-indigo-50 text-indigo-600"
                    }`}>
                      {h.channel === "EMAIL" ? <Mail size={9} /> :
                       h.channel === "WHATSAPP" ? <MessageSquare size={9} /> :
                       <Bell size={9} />}
                      {h.channel}
                    </span>
                  </td>
                  <td className="px-5 py-4">
                    <p className="text-[12px] font-medium text-slate-700">{h.user?.name || "Siswa"}</p>
                    <p className="text-[10px] text-slate-400">{h.user?.email}</p>
                  </td>
                  <td className="px-5 py-4">
                    <p className="text-[11px] text-slate-500 line-clamp-2 max-w-xs">{h.body}</p>
                  </td>
                </tr>
              ))}
            </AdminTable>
          </section>
        </div>

        {/* Realtime Recipient Preview (Database Live View) */}
        <div className="space-y-6">
          <AdminCard className="p-5">
            <h2 className="text-xs font-black uppercase tracking-widest text-[#0B213F] mb-1 flex items-center gap-2">
              <Users size={14} className="text-[#D4AF37]" /> Penerima Aktif ({students.length})
            </h2>
            <p className="text-[11px] text-slate-400 mb-4">Daftar siswa riil di database yang akan menerima broadcast.</p>

            <div className="h-px bg-slate-100 mb-4" />

            {loadingStudents ? (
              <div className="py-10 flex items-center justify-center">
                <span className="h-5 w-5 rounded-full border-2 border-slate-200 border-t-[#D4AF37] animate-spin" />
              </div>
            ) : (
              <div className="space-y-3 max-h-[460px] overflow-y-auto pr-1">
                {students.map((student, i) => (
                  <div key={i} className="rounded-xl border border-slate-100 p-3 hover:border-[#0B213F]/10 transition-all bg-slate-50/50">
                    <p className="text-[12px] font-bold text-slate-700">{student.name}</p>
                    
                    {/* Dynamic View depending on active channel */}
                    <div className="mt-1.5 space-y-1">
                      {channel === "EMAIL" || channel === "IN_APP" ? (
                        <div className="flex items-center gap-1.5 text-[10px] text-slate-400">
                          <Mail size={10} className="shrink-0" />
                          <span className="truncate">{student.email}</span>
                        </div>
                      ) : null}
                      
                      {channel === "WHATSAPP" || channel === "IN_APP" ? (
                        <div className="flex items-center gap-1.5 text-[10px] text-slate-400">
                          <MessageSquare size={10} className="shrink-0" />
                          <span>{student.phone}</span>
                        </div>
                      ) : null}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </AdminCard>
        </div>
      </div>
    </AdminPageLayout>
  );
}
