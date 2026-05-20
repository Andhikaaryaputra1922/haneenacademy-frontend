"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState, useEffect, ReactNode } from "react";
import { PremiumModal } from "@/shared/components/ui/PremiumFeedback";
import { LogOut, Settings, HelpCircle, ChevronLeft, ChevronRight, Clock } from "lucide-react";

export interface NavItem {
  label: string;
  icon: ReactNode;
  href: string;
}

interface BaseSidebarProps {
  /** Display name of the user */
  name?: string;
  /** User email */
  email?: string;
  /** Role label shown under avatar */
  roleLabel?: string;
  /** Home href (logo link) */
  homeHref: string;
  /** Main navigation items */
  navItems: NavItem[];
  /** Settings page href */
  settingsHref: string;
  /** Logout modal message */
  logoutMessage?: string;
  /** Optional help button handler */
  onHelp?: () => void;
}

export default function BaseSidebar({
  name,
  email,
  roleLabel = "User",
  homeHref,
  navItems,
  settingsHref,
  logoutMessage = "Yakin ingin keluar?",
  onHelp,
}: BaseSidebarProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [logoutLoading, setLogoutLoading] = useState(false);
  const [showLogoutModal, setShowLogoutModal] = useState(false);
  const [now, setNow] = useState<Date | null>(null);
  const [mounted, setMounted] = useState(false);
  const [activeStudents, setActiveStudents] = useState(24);
  const [latency, setLatency] = useState(12);

  useEffect(() => {
    setMounted(true);
    setNow(new Date());
    const timer = setInterval(() => setNow(new Date()), 1_000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    if (roleLabel.toLowerCase() !== "admin") return;
    
    const fetchRealStats = async () => {
      try {
        const startTime = performance.now();
        const res = await fetch("/api/admin/users?role=STUDENT", {
          credentials: "include",
          cache: "no-store"
        });
        const endTime = performance.now();
        
        if (res.ok) {
          const data = await res.json();
          setActiveStudents((data.users ?? []).length);
          setLatency(Math.round(endTime - startTime));
        }
      } catch (err) {
        console.error("Gagal memuat status sistem:", err);
      }
    };

    fetchRealStats();
    const interval = setInterval(fetchRealStats, 10000); // Update setiap 10 detik
    return () => clearInterval(interval);
  }, [roleLabel]);

  useEffect(() => {
    const handleToggle = () => setMobileOpen(prev => !prev);
    const handleClose = () => setMobileOpen(false);
    window.addEventListener("toggle-sidebar", handleToggle);
    window.addEventListener("close-sidebar", handleClose);
    return () => {
      window.removeEventListener("toggle-sidebar", handleToggle);
      window.removeEventListener("close-sidebar", handleClose);
    };
  }, []);

  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  const W = mobileOpen ? 220 : (collapsed ? 72 : 220);

  const handleLogout = async () => {
    setLogoutLoading(true);
    try {
      const res = await fetch("/api/auth/logout", { method: "POST", credentials: "include" });
      if (res.ok) { router.push("/login"); router.refresh(); }
    } catch { alert("Gagal logout"); }
    finally { setLogoutLoading(false); setShowLogoutModal(false); }
  };

  const initials = name
    ? name.split(" ").map(n => n[0]).join("").slice(0, 2).toUpperCase()
    : roleLabel.slice(0, 2).toUpperCase();

  const isActive = (href: string) =>
    pathname === href || (href !== homeHref && pathname.startsWith(href));

  return (
    <>
      <PremiumModal
        isOpen={showLogoutModal}
        onClose={() => setShowLogoutModal(false)}
        onConfirm={handleLogout}
        title="Logout"
        message={logoutMessage}
        type="logout"
        confirmText="Logout"
        loading={logoutLoading}
      />

      {/* ── Mobile Backdrop Overlay ── */}
      {mobileOpen && (
        <div
          onClick={() => setMobileOpen(false)}
          className="fixed inset-0 z-40 bg-black/60 backdrop-blur-sm lg:hidden transition-opacity duration-300"
        />
      )}

      {/* ── Sidebar ── */}
      <aside
        style={{ width: `${W}px` }}
        className={`
          fixed left-0 top-0 z-50 flex h-screen flex-col bg-[#0B213F] overflow-hidden shadow-[4px_0_24px_rgba(0,0,0,0.15)] border-r border-white/5
          transition-all duration-300 ease-in-out
          ${mobileOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"}
        `}
      >
        {/* ── Logo ── */}
        <div className={`flex h-24 shrink-0 items-center justify-center overflow-hidden border-b border-white/5 ${collapsed ? "px-2" : "px-0"}`}>
          <Link href={homeHref} className="relative h-20 w-full flex items-center justify-center">
            <img
              src="/images/logo.svg"
              alt="Haneen Academy"
              className={`w-full h-full object-contain transition-all duration-500 ${collapsed ? "scale-150" : "scale-[3.5]"}`}
              style={{ filter: "brightness(0) invert(1)" }}
            />
          </Link>
        </div>

        {/* ── Nav ── */}
        <nav className="flex-1 overflow-y-auto py-3 space-y-0.5 px-2 scrollbar-none">
          {navItems.map(item => {
            const active = isActive(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                title={collapsed ? item.label : undefined}
                className={`
                  group relative flex items-center gap-3 rounded-lg px-2.5 py-2.5
                  transition-all duration-200
                  ${active
                    ? "bg-white/10 text-white"
                    : "text-white/40 hover:bg-white/5 hover:text-white/80"
                  }
                `}
              >
                {/* Gold active bar */}
                {active && (
                  <span className="absolute left-0 top-1/2 -translate-y-1/2 h-5 w-[3px] rounded-r-full bg-[#D4AF37]" />
                )}

                {/* Icon */}
                <span className={`shrink-0 ${active ? "text-white" : "text-white/40 group-hover:text-white/70"} transition-colors`}>
                  {item.icon}
                </span>

                {/* Label */}
                {!collapsed && (
                  <span className={`text-[12px] font-semibold truncate transition-colors ${active ? "text-white" : ""}`}>
                    {item.label}
                  </span>
                )}

                {/* Tooltip for collapsed */}
                {collapsed && (
                  <span className="pointer-events-none absolute left-full ml-3 whitespace-nowrap rounded-md bg-slate-800 px-2.5 py-1.5 text-[11px] font-semibold text-white opacity-0 group-hover:opacity-100 transition-opacity z-50 shadow-lg">
                    {item.label}
                  </span>
                )}
              </Link>
            );
          })}
        </nav>

        {/* ── Admin Monitor or Analog Clock ── */}
        {mounted && (() => {
          const isAdmin = roleLabel.toLowerCase() === "admin";

          if (isAdmin) {
            return !collapsed ? (
              <div className="mx-2 mb-2 rounded-xl overflow-hidden" style={{ background: "linear-gradient(135deg, rgba(212,175,55,0.06) 0%, rgba(255,255,255,0.02) 100%)", border: "1px solid rgba(212,175,55,0.15)" }}>
                <div className="flex flex-col py-3 px-3.5 gap-2.5">
                  {/* Header with Server Status */}
                  <div className="flex items-center justify-between">
                    <span className="text-[9px] font-black uppercase tracking-[0.15em] text-white/30">Monitor Sistem</span>
                    <div className="flex items-center gap-1.5 bg-emerald-500/10 border border-emerald-500/20 px-1.5 py-0.5 rounded-full">
                      <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
                      <span className="text-[8px] font-black text-emerald-400 tracking-wider">ONLINE</span>
                    </div>
                  </div>
                  
                  <div className="h-px bg-white/5" />

                  {/* Metrics */}
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-semibold text-white/40">Total Siswa</span>
                      <span className="text-[11px] font-black text-[#D4AF37] tabular-nums">{activeStudents} Siswa</span>
                    </div>

                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-semibold text-white/40">Respon Server</span>
                      <span className="text-[11px] font-black text-white/70 tabular-nums">{latency} ms</span>
                    </div>
                  </div>

                </div>
              </div>
            ) : (
              <div className="mx-auto mb-2 flex items-center justify-center">
                <div className="h-7 w-7 rounded-lg bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center" title="Sistem Online">
                  <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
                </div>
              </div>
            );
          }

          // Other roles (Teacher/Student) get the elegant Analog Clock
          if (!now) return null;
          const h = now.getHours() % 12;
          const m = now.getMinutes();
          const s = now.getSeconds();
          const hourDeg   = (h / 12) * 360 + (m / 60) * 30;
          const minuteDeg = (m / 60) * 360 + (s / 60) * 6;
          const secondDeg = (s / 60) * 360;

          const AnalogClock = ({ size }: { size: number }) => {
            const cx = size / 2;
            const r  = size / 2 - 4;
            const ticks = Array.from({ length: 60 }, (_, i) => {
              const angle = (i / 60) * 2 * Math.PI - Math.PI / 2;
              const isMajor = i % 5 === 0;
              const outer = r;
              const inner = isMajor ? r - size * 0.12 : r - size * 0.06;
              return {
                x1: cx + Math.cos(angle) * inner,
                y1: cx + Math.sin(angle) * inner,
                x2: cx + Math.cos(angle) * outer,
                y2: cx + Math.sin(angle) * outer,
                isMajor,
              };
            });

            const hand = (deg: number, length: number, width: number, color: string) => {
              const angle = (deg - 90) * (Math.PI / 180);
              return (
                <line
                  x1={cx} y1={cx}
                  x2={cx + Math.cos(angle) * length}
                  y2={cx + Math.sin(angle) * length}
                  stroke={color} strokeWidth={width}
                  strokeLinecap="round"
                />
              );
            };

            return (
              <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
                {/* Outer ring */}
                <circle cx={cx} cy={cx} r={r} fill="none" stroke="rgba(212,175,55,0.25)" strokeWidth="1" />
                {/* Tick marks */}
                {ticks.map((t, i) => (
                  <line key={i}
                    x1={t.x1} y1={t.y1} x2={t.x2} y2={t.y2}
                    stroke={t.isMajor ? "rgba(212,175,55,0.7)" : "rgba(255,255,255,0.2)"}
                    strokeWidth={t.isMajor ? 1.5 : 0.8}
                    strokeLinecap="round"
                  />
                ))}
                {/* Hour hand */}
                {hand(hourDeg,   r * 0.50, size * 0.045, "rgba(255,255,255,0.95)")}
                {/* Minute hand */}
                {hand(minuteDeg, r * 0.70, size * 0.030, "rgba(255,255,255,0.85)")}
                {/* Second hand */}
                {hand(secondDeg, r * 0.78, size * 0.018, "#D4AF37")}
                {/* Counter-weight second */}
                {hand(secondDeg + 180, r * 0.18, size * 0.018, "#D4AF37")}
                {/* Center cap */}
                <circle cx={cx} cy={cx} r={size * 0.04} fill="#D4AF37" />
                <circle cx={cx} cy={cx} r={size * 0.02} fill="#0B213F" />
              </svg>
            );
          };

          return !collapsed ? (
            <div className="mx-2 mb-2 rounded-xl overflow-hidden" style={{ background: "linear-gradient(135deg, rgba(212,175,55,0.06) 0%, rgba(255,255,255,0.02) 100%)", border: "1px solid rgba(212,175,55,0.15)" }}>
              <div className="flex flex-col items-center py-4 px-3 gap-3">
                <AnalogClock size={110} />
                <div className="h-px w-full bg-white/5" />
                <p className="text-[10px] text-white/40 font-semibold capitalize tracking-wide text-center">
                  {now.toLocaleDateString("id-ID", { weekday: "long", day: "numeric", month: "long", year: "numeric" })}
                </p>
              </div>
            </div>
          ) : (
            <div className="mx-auto mb-2 flex justify-center">
              <AnalogClock size={48} />
            </div>
          );
        })()}



        {/* ── Divider ── */}
        <div className="mx-3 border-t border-white/5" />

        {/* ── Bottom actions ── */}
        <div className="px-2 py-3 space-y-0.5">
          {/* Settings */}
          <Link
            href={settingsHref}
            title={collapsed ? "Pengaturan" : undefined}
            className="group relative flex items-center gap-3 rounded-lg px-2.5 py-2.5 text-white/40 hover:bg-white/5 hover:text-white/80 transition-all duration-200"
          >
            <Settings size={16} className="shrink-0" />
            {!collapsed && <span className="text-[12px] font-semibold">Pengaturan</span>}
            {collapsed && (
              <span className="pointer-events-none absolute left-full ml-3 whitespace-nowrap rounded-md bg-slate-800 px-2.5 py-1.5 text-[11px] font-semibold text-white opacity-0 group-hover:opacity-100 transition-opacity z-50 shadow-lg">
                Pengaturan
              </span>
            )}
          </Link>

          {/* Help (optional) */}
          {onHelp && (
            <button
              onClick={onHelp}
              title={collapsed ? "Pusat Bantuan" : undefined}
              className="group relative flex w-full items-center gap-3 rounded-lg px-2.5 py-2.5 text-white/40 hover:bg-white/5 hover:text-white/80 transition-all duration-200"
            >
              <HelpCircle size={16} className="shrink-0" />
              {!collapsed && <span className="text-[12px] font-semibold">Pusat Bantuan</span>}
              {collapsed && (
                <span className="pointer-events-none absolute left-full ml-3 whitespace-nowrap rounded-md bg-slate-800 px-2.5 py-1.5 text-[11px] font-semibold text-white opacity-0 group-hover:opacity-100 transition-opacity z-50 shadow-lg">
                  Pusat Bantuan
                </span>
              )}
            </button>
          )}

          {/* Logout */}
          <button
            onClick={() => setShowLogoutModal(true)}
            title={collapsed ? "Keluar" : undefined}
            className="group relative flex w-full items-center gap-3 rounded-lg px-2.5 py-2.5 text-white/40 hover:bg-rose-500/10 hover:text-rose-400 transition-all duration-200"
          >
            <LogOut size={16} className="shrink-0" />
            {!collapsed && <span className="text-[12px] font-semibold">Keluar</span>}
            {collapsed && (
              <span className="pointer-events-none absolute left-full ml-3 whitespace-nowrap rounded-md bg-slate-800 px-2.5 py-1.5 text-[11px] font-semibold text-white opacity-0 group-hover:opacity-100 transition-opacity z-50 shadow-lg">
                Keluar
              </span>
            )}
          </button>
        </div>

        {/* ── User info ── */}
        <div className={`border-t border-white/5 px-3 py-3 flex items-center gap-2.5 ${collapsed ? "justify-center" : ""}`}>
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#D4AF37] text-[11px] font-bold text-[#0B213F]">
            {initials}
          </div>
          {!collapsed && (
            <div className="min-w-0">
              <p className="text-[12px] font-semibold text-white truncate">{name || roleLabel}</p>
              <p className="text-[10px] text-white/40 truncate">{email || roleLabel}</p>
            </div>
          )}
        </div>

        {/* ── Collapse toggle ── */}
        <button
          onClick={() => setCollapsed(!collapsed)}
          className="absolute -right-3.5 top-[84px] hidden lg:flex h-7 w-7 items-center justify-center rounded-full border border-white/10 bg-[#0B213F] text-white/50 hover:bg-[#D4AF37] hover:text-[#0B213F] hover:border-transparent transition-all z-[100] shadow-lg"
          style={{ filter: "drop-shadow(0 2px 6px rgba(0,0,0,0.4))" }}
        >
          {collapsed ? <ChevronRight size={13} /> : <ChevronLeft size={13} />}
        </button>
      </aside>

      {/* ── Spacer ── */}
      <div
        style={{ width: `${W}px`, transition: "width 0.3s ease" }}
        className="hidden lg:block shrink-0"
      />
    </>
  );
}
