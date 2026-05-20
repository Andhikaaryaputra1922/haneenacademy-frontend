import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { getAuthCookieName, verifyUserJwt } from "@/shared/lib/auth/jwt";
import { prisma } from "@/shared/lib/prisma";

export async function GET(request: Request) {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get(getAuthCookieName())?.value;
    const auth = token ? await verifyUserJwt(token).catch(() => null) : null;
    
    if (!auth || auth.role !== "STUDENT") {
      return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    }

    const notifications = await prisma.notification.findMany({
      where: { userId: auth.uid },
      orderBy: { createdAt: "desc" },
      take: 20
    });

    return NextResponse.json({ success: true, notifications });
  } catch (err: any) {
    return NextResponse.json({ message: err.message || "Server Error" }, { status: 500 });
  }
}

export async function PUT(request: Request) {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get(getAuthCookieName())?.value;
    const auth = token ? await verifyUserJwt(token).catch(() => null) : null;
    
    if (!auth || auth.role !== "STUDENT") {
      return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    }

    // Mark all notifications as read for this student
    await prisma.notification.updateMany({
      where: { userId: auth.uid, isRead: false },
      data: { isRead: true }
    });

    return NextResponse.json({ success: true, message: "Semua notifikasi ditandai telah dibaca" });
  } catch (err: any) {
    return NextResponse.json({ message: err.message || "Server Error" }, { status: 500 });
  }
}
