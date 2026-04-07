import { NextResponse } from 'next/server';
import { getData, setData } from '../../../lib/storage';

export async function GET() {
  const clients = getData('clients') || [];
  const settings = getData('settings') || {};
  return NextResponse.json({ clients, settings });
}

export async function POST(request) {
  const body = await request.json();
  if (body.clients) setData('clients', body.clients);
  if (body.settings) setData('settings', body.settings);
  if (body.team) setData('team', body.team);
  if (body.suppliers) setData('suppliers', body.suppliers);
  return NextResponse.json({ ok: true });
}
