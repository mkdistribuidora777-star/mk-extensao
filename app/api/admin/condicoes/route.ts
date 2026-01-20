import { supabaseAdmin } from "@/lib/supabase";
import { NextResponse } from "next/server";

function checkAuth(req: Request) {
  return (
    req.headers.get("authorization") ===
    `Bearer ${process.env.NEXT_PUBLIC_ADMIN_TOKEN}`
  );
}

export async function POST(req: Request) {
  if (!checkAuth(req)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await req.json();

  // Normaliza para array (1 ou vários registros)
  const data = Array.isArray(body) ? body : [body];

  if (!data.length) {
    return NextResponse.json({ error: "Nenhum dado enviado" }, { status: 400 });
  }

  const { error } = await supabaseAdmin
    .from("condicoes_pagamento")
    .insert(data);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({
    ok: true,
    inserted: data.length,
  });
}

export async function PUT(req: Request) {
  if (!checkAuth(req)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await req.json();

  if (!body.id) {
    return NextResponse.json(
      { error: "ID é obrigatório para atualização" },
      { status: 400 }
    );
  }

  const { error } = await supabaseAdmin
    .from("condicoes_pagamento")
    .update(body)
    .eq("id", body.id);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ ok: true });
}

export async function DELETE(req: Request) {
  if (!checkAuth(req)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await req.json();

  if (!id) {
    return NextResponse.json(
      { error: "ID é obrigatório para exclusão" },
      { status: 400 }
    );
  }

  const { error } = await supabaseAdmin
    .from("condicoes_pagamento")
    .delete()
    .eq("id", id);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ ok: true });
}
