"use client";

import React, { useState, useEffect } from "react";
import { Sliders, Save, Image, Eye, HelpCircle, Phone, MapPin, Sparkles, Check } from "lucide-react";
import { Toast } from "@/shared/components/ui/PremiumFeedback";
import AdminPageLayout, {
  AdminButton, AdminCard, AdminInput, AdminTextarea, AdminSelect
} from "@/features/users/components/layouts/AdminPageLayout";

export default function AdminLandingCMSPage() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: "success" | "error" | "info" } | null>(null);

  // CMS Form States
  const [heroTitle, setHeroTitle] = useState("");
  const [heroSubtitle, setHeroSubtitle] = useState("");
  const [heroImage, setHeroImage] = useState("");
  
  const [stat1Val, setStat1Val] = useState("");
  const [stat1Lbl, setStat1Lbl] = useState("");
  const [stat2Val, setStat2Val] = useState("");
  const [stat2Lbl, setStat2Lbl] = useState("");
  const [stat3Val, setStat3Val] = useState("");
  const [stat3Lbl, setStat3Lbl] = useState("");

  const [aboutTitle, setAboutTitle] = useState("");
  const [aboutSubtitle, setAboutSubtitle] = useState("");

  const [whatsappNumber, setWhatsappNumber] = useState("");
  const [contactAddress, setContactAddress] = useState("");

  // Advanced Configurations
  const [accentColor, setAccentColor] = useState<"gold" | "green" | "blue">("gold");
  const [partners, setPartners] = useState("");
  const [showStats, setShowStats] = useState(true);
  const [showPartners, setShowPartners] = useState(true);
  const [showMetodologi, setShowMetodologi] = useState(true);

  // ── Fetch Current CMS Config ──
  useEffect(() => {
    async function loadConfig() {
      try {
        const res = await fetch("/api-local/admin/landing-cms");
        if (res.ok) {
          const config = await res.json();
          setHeroTitle(config.heroTitle || "");
          setHeroSubtitle(config.heroSubtitle || "");
          setHeroImage(config.heroImage || "");
          
          setStat1Val(config.stat1Val || "");
          setStat1Lbl(config.stat1Lbl || "");
          setStat2Val(config.stat2Val || "");
          setStat2Lbl(config.stat2Lbl || "");
          setStat3Val(config.stat3Val || "");
          setStat3Lbl(config.stat3Lbl || "");

          setAboutTitle(config.aboutTitle || "");
          setAboutSubtitle(config.aboutSubtitle || "");

          setWhatsappNumber(config.whatsappNumber || "");
          setContactAddress(config.contactAddress || "");

          // Advanced settings fallbacks
          setAccentColor(config.accentColor || "gold");
          setPartners(config.partners || "UI, ITB, UGM, Al-Azhar, LIPIA");
          setShowStats(config.showStats !== false);
          setShowPartners(config.showPartners !== false);
          setShowMetodologi(config.showMetodologi !== false);
        }
      } catch (err) {
        console.error("Gagal memuat CMS:", err);
      } finally {
        setLoading(false);
      }
    }
    loadConfig();
  }, []);

  // ── Save CMS Config ──
  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);

    try {
      const res = await fetch("/api-local/admin/landing-cms", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          heroTitle,
          heroSubtitle,
          heroImage,
          stat1Val,
          stat1Lbl,
          stat2Val,
          stat2Lbl,
          stat3Val,
          stat3Lbl,
          aboutTitle,
          aboutSubtitle,
          whatsappNumber,
          contactAddress,
          accentColor,
          partners,
          showStats,
          showPartners,
          showMetodologi
        }),
        credentials: "include"
      });

      if (res.ok) {
        setToast({ message: "Konfigurasi Landing Page berhasil disimpan & aktif!", type: "success" });
      } else {
        const err = await res.json();
        setToast({ message: err.message || "Gagal menyimpan konfigurasi", type: "error" });
      }
    } catch (err) {
      setToast({ message: "Terjadi kesalahan jaringan", type: "error" });
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <AdminPageLayout title="CMS Landing Page" subtitle="Loading editor...">
        <div className="py-20 flex flex-col items-center justify-center gap-3">
          <span className="h-8 w-8 rounded-full border-2 border-slate-200 border-t-[#D4AF37] animate-spin" />
          <p className="text-sm text-slate-400">Memuat konfigurasi halaman utama...</p>
        </div>
      </AdminPageLayout>
    );
  }

  return (
    <AdminPageLayout
      title="Manajemen Landing Page (CMS)"
      subtitle="Kustomisasi konten gambar, teks hero, statistik, dan kontak landing page Haneen Academy."
    >
      {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}

      <form onSubmit={handleSave} className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        {/* Editor form panel */}
        <div className="xl:col-span-2 space-y-6">
          
          {/* Hero Section */}
          <AdminCard className="p-6">
            <h2 className="text-sm font-bold text-slate-800 flex items-center gap-2 mb-4">
              <Sparkles size={15} className="text-[#D4AF37]" /> Bagian Hero (Layar Utama)
            </h2>
            <div className="space-y-4">
              <AdminInput
                label="Judul Hero Halaman Utama"
                placeholder="Revolusi Belajar dengan Keberkahan"
                required
                value={heroTitle}
                onChange={e => setHeroTitle(e.target.value)}
              />
              <AdminTextarea
                label="Subjudul Hero Halaman Utama"
                placeholder="Haneen Academy memadukan kurikulum Islam klasik..."
                required
                rows={3}
                value={heroSubtitle}
                onChange={e => setHeroSubtitle(e.target.value)}
              />
              <AdminInput
                label="URL Gambar Utama / Banner Preview Platform"
                placeholder="Contoh: https://images.unsplash.com/..."
                required
                value={heroImage}
                onChange={e => setHeroImage(e.target.value)}
              />
            </div>
          </AdminCard>

          {/* Stats Section */}
          <AdminCard className="p-6">
            <h2 className="text-sm font-bold text-slate-800 flex items-center gap-2 mb-4">
              <Eye size={15} className="text-[#D4AF37]" /> Angka Statistik (Dashboard Preview)
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="space-y-2 border border-slate-100 rounded-xl p-3 bg-slate-50/50">
                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Statistik 1</p>
                <AdminInput label="Nilai Stat 1" placeholder="4k+" required value={stat1Val} onChange={e => setStat1Val(e.target.value)} />
                <AdminInput label="Label Stat 1" placeholder="Alumni Sukses" required value={stat1Lbl} onChange={e => setStat1Lbl(e.target.value)} />
              </div>
              <div className="space-y-2 border border-slate-100 rounded-xl p-3 bg-slate-50/50">
                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Statistik 2</p>
                <AdminInput label="Nilai Stat 2" placeholder="50+" required value={stat2Val} onChange={e => setStat2Val(e.target.value)} />
                <AdminInput label="Label Stat 2" placeholder="Mentor Ahli" required value={stat2Lbl} onChange={e => setStat2Lbl(e.target.value)} />
              </div>
              <div className="space-y-2 border border-slate-100 rounded-xl p-3 bg-slate-50/50">
                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Statistik 3</p>
                <AdminInput label="Nilai Stat 3" placeholder="4.9" required value={stat3Val} onChange={e => setStat3Val(e.target.value)} />
                <AdminInput label="Label Stat 3" placeholder="Rating Bintang" required value={stat3Lbl} onChange={e => setStat3Lbl(e.target.value)} />
              </div>
            </div>
          </AdminCard>

          {/* About/Metodologi Section */}
          <AdminCard className="p-6">
            <h2 className="text-sm font-bold text-slate-800 flex items-center gap-2 mb-4">
              <HelpCircle size={15} className="text-[#D4AF37]" /> Bagian Metodologi / Tentang Haneen
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <AdminInput
                label="Label Atas Section"
                placeholder="Metodologi Haneen"
                required
                value={aboutSubtitle}
                onChange={e => setAboutSubtitle(e.target.value)}
              />
              <AdminInput
                label="Judul Utama Section"
                placeholder="Ekosistem Belajar yang Revolusioner."
                required
                value={aboutTitle}
                onChange={e => setAboutTitle(e.target.value)}
              />
            </div>
          </AdminCard>

          {/* Contact Section */}
          <AdminCard className="p-6">
            <h2 className="text-sm font-bold text-slate-800 flex items-center gap-2 mb-4">
              <Phone size={15} className="text-[#D4AF37]" /> Informasi Kontak & Footer
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <AdminInput
                label="Nomor WhatsApp Admin (Dengan Kode Negara)"
                placeholder="+628123456789"
                required
                value={whatsappNumber}
                onChange={e => setWhatsappNumber(e.target.value)}
              />
              <AdminInput
                label="Alamat Fisik Kantor Haneen"
                placeholder="Jl. Haneen, Yogyakarta"
                required
                value={contactAddress}
                onChange={e => setContactAddress(e.target.value)}
              />
            </div>
          </AdminCard>

          {/* Tema Warna & Pengaturan Layout (Upgraded CMS Feature!) */}
          <AdminCard className="p-6">
            <h2 className="text-sm font-bold text-slate-800 flex items-center gap-2 mb-4">
              <Sliders size={15} className="text-[#D4AF37]" /> Tema Warna & Pengaturan Layout
            </h2>
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <AdminSelect
                  label="Warna Aksen Tema Halaman Utama (Accent Color)"
                  value={accentColor}
                  onChange={e => setAccentColor(e.target.value as any)}
                >
                  <option value="gold">Emas Mewah (Gold - Default)</option>
                  <option value="green">Hijau Islami (Islamic Green)</option>
                  <option value="blue">Biru Samudra (Ocean Blue)</option>
                </AdminSelect>

                <AdminInput
                  label="Daftar Universitas Mitra / Logo (Pisahkan dengan koma)"
                  placeholder="UI, ITB, UGM, Al-Azhar, LIPIA"
                  required
                  value={partners}
                  onChange={e => setPartners(e.target.value)}
                />
              </div>

              <div className="h-px bg-slate-100 my-2" />

              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Visibilitas Bagian Halaman (Section Toggles)</p>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <label className="flex items-center gap-2.5 p-3 rounded-xl border border-slate-200 bg-slate-50/50 hover:bg-slate-50 cursor-pointer transition-all">
                  <input
                    type="checkbox"
                    checked={showStats}
                    onChange={e => setShowStats(e.target.checked)}
                    className="h-4 w-4 rounded border-slate-300 text-[#0B213F] focus:ring-[#0B213F]"
                  />
                  <div className="text-left">
                    <p className="text-xs font-bold text-slate-700">Angka Statistik</p>
                    <p className="text-[9px] text-slate-400">Tampilkan total alumni & rating.</p>
                  </div>
                </label>

                <label className="flex items-center gap-2.5 p-3 rounded-xl border border-slate-200 bg-slate-50/50 hover:bg-slate-50 cursor-pointer transition-all">
                  <input
                    type="checkbox"
                    checked={showPartners}
                    onChange={e => setShowPartners(e.target.checked)}
                    className="h-4 w-4 rounded border-slate-300 text-[#0B213F] focus:ring-[#0B213F]"
                  />
                  <div className="text-left">
                    <p className="text-xs font-bold text-slate-700">Mitra Universitas</p>
                    <p className="text-[9px] text-slate-400">Tampilkan logo UI, ITB, UGM, dsb.</p>
                  </div>
                </label>

                <label className="flex items-center gap-2.5 p-3 rounded-xl border border-slate-200 bg-slate-50/50 hover:bg-slate-50 cursor-pointer transition-all">
                  <input
                    type="checkbox"
                    checked={showMetodologi}
                    onChange={e => setShowMetodologi(e.target.checked)}
                    className="h-4 w-4 rounded border-slate-300 text-[#0B213F] focus:ring-[#0B213F]"
                  />
                  <div className="text-left">
                    <p className="text-xs font-bold text-slate-700">Section Bento Grid</p>
                    <p className="text-[9px] text-slate-400">Tampilkan metodologi ekosistem.</p>
                  </div>
                </label>
              </div>
            </div>
          </AdminCard>

          <div className="flex justify-end">
            <AdminButton type="submit" loading={saving} className="flex items-center gap-2">
              <Save size={14} /> Simpan Semua Perubahan
            </AdminButton>
          </div>
        </div>

        {/* Live preview in CMS editor */}
        <div className="space-y-6">
          <AdminCard className="p-5 border-2 border-dashed border-slate-200 bg-slate-50/50">
            <h3 className="text-xs font-black uppercase tracking-widest text-[#0B213F] mb-1 flex items-center gap-2">
              <Eye size={14} className="text-[#D4AF37]" /> Live Tampilan Landing Page
            </h3>
            <p className="text-[11px] text-slate-400 mb-4">Visualisasi instan data sebelum dipublish.</p>
            
            <div className="h-px bg-slate-200 mb-4" />

            {/* Simulated Desktop Landing Page Preview */}
            <div className="rounded-xl border border-slate-200 bg-[#061224] p-4 text-white overflow-hidden shadow-inner text-left">
              {/* Header bar */}
              <div className="flex items-center justify-between border-b border-white/5 pb-2 mb-3">
                <span className="text-[9px] font-black tracking-widest text-[#D4AF37]">HANEEN ACADEMY</span>
                <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
              </div>

              {/* Title */}
              <h4 className="text-[14px] font-black text-white leading-tight mb-2">
                {heroTitle || "Revolusi Belajar dengan Keberkahan"}
              </h4>
              
              {/* Subtitle */}
              <p className="text-[9px] text-white/50 leading-relaxed mb-3 line-clamp-3">
                {heroSubtitle || "Haneen Academy memadukan kurikulum Islam klasik..."}
              </p>

              {/* Action Button (Dynamic Color!) */}
              <div className={`w-full py-1.5 rounded-lg text-center text-[9px] font-black uppercase tracking-widest mb-4 transition-colors ${
                accentColor === "green" ? "bg-[#10B981] text-white" :
                accentColor === "blue" ? "bg-[#3B82F6] text-white" :
                "bg-[#D4AF37] text-[#061224]"
              }`}>
                Mulai Perjalananmu
              </div>

              {/* Stats (Conditional Visibility & Dynamic Star Color!) */}
              {showStats && (
                <div className="grid grid-cols-3 gap-2 border-t border-white/5 pt-3 mb-4 text-center">
                  <div>
                    <p className="text-[11px] font-bold text-white">
                      {stat1Val || "4k+"}
                      <span className={accentColor === "green" ? "text-[#10B981]" : accentColor === "blue" ? "text-[#3B82F6]" : "text-[#D4AF37]"}>★</span>
                    </p>
                    <p className="text-[7px] text-white/40 font-bold uppercase">{stat1Lbl || "Alumni"}</p>
                  </div>
                  <div>
                    <p className="text-[11px] font-bold text-white">
                      {stat2Val || "50+"}
                      <span className={accentColor === "green" ? "text-[#10B981]" : accentColor === "blue" ? "text-[#3B82F6]" : "text-[#D4AF37]"}>★</span>
                    </p>
                    <p className="text-[7px] text-white/40 font-bold uppercase">{stat2Lbl || "Mentor"}</p>
                  </div>
                  <div>
                    <p className="text-[11px] font-bold text-white">
                      {stat3Val || "4.9"}
                      <span className={accentColor === "green" ? "text-[#10B981]" : accentColor === "blue" ? "text-[#3B82F6]" : "text-[#D4AF37]"}>★</span>
                    </p>
                    <p className="text-[7px] text-white/40 font-bold uppercase">{stat3Lbl || "Rating"}</p>
                  </div>
                </div>
              )}

              {/* Image Preview inside simulated desktop viewport */}
              <div className="relative rounded-lg overflow-hidden border border-white/10 h-28 bg-[#1a3a6e]">
                {heroImage ? (
                  <img src={heroImage} alt="Hero Banner Preview" className="w-full h-full object-cover opacity-80" onError={(e) => (e.currentTarget.src = "https://images.unsplash.com/photo-1516321318423-f06f85e504b3?q=80&w=2000&auto=format")} />
                ) : (
                  <div className="h-full flex items-center justify-center">
                    <Image size={24} className="text-[#D4AF37]/30" />
                  </div>
                )}
              </div>

              {/* Dynamic Partners / Mitra Preview list */}
              {showPartners && partners && (
                <div className="mt-3 pt-2.5 border-t border-white/5 flex flex-wrap gap-1.5 items-center justify-start">
                  <span className="text-[6.5px] font-black uppercase text-white/30 tracking-widest mr-1">Mitra:</span>
                  {partners.split(",").map((p, idx) => (
                    <span key={idx} className="text-[7px] px-1.5 py-0.5 rounded bg-white/5 border border-white/10 font-bold tracking-tight text-white/70">
                      {p.trim()}
                    </span>
                  ))}
                </div>
              )}

              {/* Contact simulated section */}
              <div className="mt-3 pt-2.5 border-t border-white/5 space-y-1">
                <div className="flex items-center gap-1.5 text-[8px] text-white/60">
                  <Phone size={8} className={accentColor === "green" ? "text-[#10B981]" : accentColor === "blue" ? "text-[#3B82F6]" : "text-[#D4AF37]"} />
                  <span>WhatsApp: {whatsappNumber || "+62812..."}</span>
                </div>
                <div className="flex items-center gap-1.5 text-[8px] text-white/60">
                  <MapPin size={8} className={accentColor === "green" ? "text-[#10B981]" : accentColor === "blue" ? "text-[#3B82F6]" : "text-[#D4AF37]"} />
                  <span className="truncate">Kantor: {contactAddress || "Jl. Haneen, Yogyakarta"}</span>
                </div>
              </div>
            </div>
          </AdminCard>
        </div>
      </form>
    </AdminPageLayout>
  );
}
