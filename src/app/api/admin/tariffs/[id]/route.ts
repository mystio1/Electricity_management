import { NextRequest, NextResponse } from "next/server";
import dbConnect from "@/lib/mongodb";
import Tariff from "@/models/Tariff";
import { getAuthUser, requireRole } from "@/lib/auth";

export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const authUser = await getAuthUser(req);
    if (!requireRole(authUser, ["admin"])) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    await dbConnect();
    const { id } = await params;
    const body = await req.json();

    if (body.isActive) {
      const existing = await Tariff.findById(id);
      if (existing) {
        await Tariff.updateMany(
          { connectionType: existing.connectionType, _id: { $ne: id } },
          { isActive: false }
        );
      }
    }

    const tariff = await Tariff.findByIdAndUpdate(id, body, { new: true });
    return NextResponse.json({ tariff });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Internal server error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const authUser = await getAuthUser(req);
    if (!requireRole(authUser, ["admin"])) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    await dbConnect();
    const { id } = await params;
    await Tariff.findByIdAndDelete(id);
    return NextResponse.json({ message: "Tariff deleted" });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Internal server error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
