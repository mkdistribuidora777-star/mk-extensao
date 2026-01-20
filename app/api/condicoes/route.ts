import { supabase } from "@/lib/supabase";
import { NextResponse } from "next/server";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization",
};

export async function OPTIONS() {
  return new NextResponse(null, {
    status: 200,
    headers: corsHeaders,
  });
}

export async function GET() {
  const { data, error } = await supabase
    .from("condicoes_pagamento")
    .select("*")
    .eq("ativo", true)
    .order("valor_minimo", { ascending: true });

  if (error) {
    console.error(error);
    return NextResponse.json([], {
      status: 500,
      headers: corsHeaders,
    });
  }

  return NextResponse.json(data ?? [], {
    headers: corsHeaders,
  });
}
