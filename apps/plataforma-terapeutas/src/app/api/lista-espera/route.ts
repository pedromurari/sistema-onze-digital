import { NextResponse } from 'next/server';

// Lista de espera do pré-lançamento. Repassa o cadastro para a rota do site do
// IDM, que grava o lead no CRM no canal "Lista de espera — Plataforma para
// terapeutas" (fora do Kanban da vendedora). Assim este projeto não precisa de
// nenhuma chave do CRM.
const DESTINO = 'https://institutodespertamente.com.br/api/lista-espera';

export async function POST(request: Request) {
  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Corpo inválido.' }, { status: 400 });
  }
  const res = await fetch(DESTINO, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      nome: body.nome,
      whatsapp: body.whatsapp,
      perfil: body.perfil,
      website: body.website,
      produto: 'plataforma-terapeutas',
      referrer: request.headers.get('referer') ?? '',
      utm_source: body.utm_source,
      utm_campaign: body.utm_campaign
    })
  }).catch(() => null);
  if (!res) return NextResponse.json({ error: 'Não foi possível registrar agora.' }, { status: 502 });
  const json = await res.json().catch(() => ({}));
  return NextResponse.json(json, { status: res.status });
}
