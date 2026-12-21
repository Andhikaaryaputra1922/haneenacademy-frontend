"use client";

import BaseSidebar from "./BaseSidebar";
import {
  LayoutDashboard, CalendarDays, Package, Users,
  CreditCard, Clock, ClipboardList, Award, BookOpen, LifeBuoy, Bell, Sliders, Target
} from "lucide-react";

export default function AdminSidebar({ name, email }: { name?: string; email?: string }) {
  const navItems = [
    { label: "Dashboard",       icon: <LayoutDashboard size={16} />, href: "/admin" },
    { label: "Angkatan",        icon: <CalendarDays size={16} />,    href: "/admin/batches" },
    { label: "Paket",           icon: <Package size={16} />,         href: "/admin/packages" },
    { label: "User",            icon: <Users size={16} />,           href: "/admin/users" },
    { label: "Transaksi",       icon: <CreditCard size={16} />,      href: "/admin/transactions" },
    { label: "Broadcast Promo",  icon: <Bell size={16} />,            href: "/admin/broadcast" },
    { label: "Edit Landing Page", icon: <Sliders size={16} />,        href: "/admin/landing-cms" },
    { label: "Jadwal",          icon: <Clock size={16} />,           href: "/admin/schedules" },
    { label: "Presensi",        icon: <ClipboardList size={16} />,   href: "/admin/attendance" },
    { label: "Tryout SKD",      icon: <Target size={16} />,          href: "/admin/tryouts" },
    { label: "Sertifikat",      icon: <Award size={16} />,           href: "/admin/certificates" },
    { label: "Mata Pelajaran",  icon: <BookOpen size={16} />,        href: "/admin/courses" },
    { label: "Pusat Bantuan",   icon: <LifeBuoy size={16} />,        href: "/admin/help" },
  ];



  return (
    <BaseSidebar
      name={name}
      email={email}
      roleLabel="Admin"
      homeHref="/admin"
      navItems={navItems}
      settingsHref="/admin/settings"
      logoutMessage="Keluar dari Panel Admin?"
    />
  );
}
