import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { getAuthCookieName, verifyUserJwt } from "@/shared/lib/auth/jwt";
import { promises as fs } from "fs";
import path from "path";

const getConfigPath = () => path.join(process.cwd(), "src/shared/config/landing.json");

export async function GET(request: Request) {
  try {
    const filePath = getConfigPath();
    const data = await fs.readFile(filePath, "utf-8");
    return NextResponse.json(JSON.parse(data));
  } catch (err: any) {
    return NextResponse.json({ message: "Gagal membaca konfigurasi landing page" }, { status: 500 });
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

    const body = await request.json();
    
    // Simple validation of required CMS parameters
    const required = [
      "heroTitle", "heroSubtitle", "heroImage", 
      "stat1Val", "stat1Lbl", "stat2Val", "stat2Lbl", "stat3Val", "stat3Lbl",
      "aboutTitle", "aboutSubtitle", "whatsappNumber", "contactAddress",
      "accentColor", "partners"
    ];

    for (const key of required) {
      if (body[key] === undefined || body[key] === null) {
        return NextResponse.json({ message: `Field ${key} wajib diisi!` }, { status: 400 });
      }
    }

    // Default boolean toggles if missing
    if (body.showStats === undefined) body.showStats = true;
    if (body.showPartners === undefined) body.showPartners = true;
    if (body.showMetodologi === undefined) body.showMetodologi = true;

    const filePath = getConfigPath();
    await fs.writeFile(filePath, JSON.stringify(body, null, 2), "utf-8");

    return NextResponse.json({
      success: true,
      message: "Konfigurasi landing page berhasil diperbarui!"
    });
  } catch (err: any) {
    return NextResponse.json({ message: err.message || "Server Error" }, { status: 500 });
  }
}
