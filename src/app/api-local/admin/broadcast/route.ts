import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { getAuthCookieName, verifyUserJwt } from "@/shared/lib/auth/jwt";
import { prisma } from "@/shared/lib/prisma";

export async function GET(request: Request) {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get(getAuthCookieName())?.value;
    const auth = token ? await verifyUserJwt(token).catch(() => null) : null;
    
    if (!auth || auth.role !== "ADMIN") {
      return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    }

    // Fetch broadcast history
    const notifications = await prisma.notification.findMany({
      orderBy: { createdAt: "desc" },
      take: 50,
      include: {
        user: {
          select: { name: true, email: true, phone: true }
        }
      }
    });

    return NextResponse.json({ success: true, notifications });
  } catch (err: any) {
    return NextResponse.json({ message: err.message || "Server Error" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get(getAuthCookieName())?.value;
    const auth = token ? await verifyUserJwt(token).catch(() => null) : null;
    
    if (!auth || auth.role !== "ADMIN") {
      return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    }

    const { title, body, channel } = await request.json();
    if (!title || !body || !channel) {
      return NextResponse.json({ message: "Title, body, and channel are required" }, { status: 400 });
    }

    // Fetch all active students from the database
    const students = await prisma.user.findMany({
      where: { role: "STUDENT" },
      select: { id: true, name: true, email: true, phone: true }
    });

    if (students.length === 0) {
      return NextResponse.json({ message: "Tidak ada siswa terdaftar untuk dikirimi broadcast" }, { status: 400 });
    }

    // Write to in-app database model if channel is IN_APP
    if (channel === "IN_APP" || channel === "ALL") {
      await prisma.notification.createMany({
        data: students.map(s => ({
          userId: s.id,
          title,
          body,
          channel: "IN_APP",
        }))
      });
    }

    // Prepare recipients summary
    const recipients = students.map(s => ({
      name: s.name || "Tanpa Nama",
      email: s.email,
      phone: s.phone || "Tidak ada nomor"
    }));

    return NextResponse.json({
      success: true,
      message: `Berhasil membroadcast pesan ke ${students.length} siswa!`,
      recipients
    });
  } catch (err: any) {
    return NextResponse.json({ message: err.message || "Server Error" }, { status: 500 });
  }
}
