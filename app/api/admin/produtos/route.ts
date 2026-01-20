import { supabaseAdmin } from "@/lib/supabase";
import { NextResponse } from "next/server";

function checkAuth(req: Request) {
  return (
    req.headers.get("authorization") ===
    `Bearer ${process.env.NEXT_PUBLIC_ADMIN_TOKEN}`
  );
}

export async function POST(req: Request) {
  if (!checkAuth(req))
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json();

  // Garante que seja array
  const data = Array.isArray(body) ? body : [body];

  const { error } = await supabaseAdmin.from("produtos_embalagem").insert(data);

  if (error)
    return NextResponse.json({ error: error.message }, { status: 500 });

  return NextResponse.json({
    ok: true,
    inserted: data.length,
  });
}

export async function PUT(req: Request) {
  if (!checkAuth(req))
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json();

  const { error } = await supabaseAdmin
    .from("produtos_embalagem")
    .update(body)
    .eq("id", body.id);

  if (error)
    return NextResponse.json({ error: error.message }, { status: 500 });

  return NextResponse.json({ ok: true });
}

export async function DELETE(req: Request) {
  if (!checkAuth(req))
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await req.json();

  const { error } = await supabaseAdmin
    .from("produtos_embalagem")
    .delete()
    .eq("id", id);

  if (error)
    return NextResponse.json({ error: error.message }, { status: 500 });

  return NextResponse.json({ ok: true });
}
