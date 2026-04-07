import { NextResponse } from 'next/server';
import { getData, setData } from '../../../../lib/storage';

export async function GET(request, { params }) {
  const { token } = params;
  const clients = getData('clients') || [];
  const settings = getData('settings') || {};

  // Find stage with this token across all clients
  for (const client of clients) {
    const stage = (client.stages || []).find(s => s.approvalToken === token);
    if (stage) {
      return NextResponse.json({
        client: {
          contractNumber: client.contractNumber,
          companyName: client.companyName,
          address: client.address,
        },
        stage: {
          id: stage.id,
          name: stage.name,
          icon: stage.icon,
          status: stage.status,
          files: stage.files || [],
          comments: stage.comments || [],
        },
        settings,
      });
    }
  }

  return NextResponse.json({ error: 'Token not found' }, { status: 404 });
}

export async function POST(request, { params }) {
  const { token } = params;
  const { action, comment } = await request.json();
  const clients = getData('clients') || [];

  for (const client of clients) {
    const stageIdx = (client.stages || []).findIndex(s => s.approvalToken === token);
    if (stageIdx >= 0) {
      const stage = client.stages[stageIdx];
      const now = new Date().toISOString();

      if (action === 'approve') {
        stage.status = 'approved';
        stage.clientResponse = { action: 'approved', comment: comment || '', at: now };
        if (comment) stage.comments = [...(stage.comments || []), { from: 'client', text: comment, at: now }];
      } else {
        stage.status = 'revision';
        stage.clientResponse = { action: 'revision', comment, at: now };
        stage.comments = [...(stage.comments || []), { from: 'client', text: comment, at: now }];
      }

      stage.updatedAt = now;
      client.stages[stageIdx] = stage;

      // Add to timeline
      client.timeline = [...(client.timeline || []), {
        id: Date.now().toString(36),
        at: now,
        action: action === 'approve' ? 'client_approved' : 'client_revision',
        stageId: stage.id,
        stageName: stage.name,
        detail: action === 'approve' ? (comment || 'Утверждено клиентом') : comment,
      }];

      setData('clients', clients);
      return NextResponse.json({ ok: true });
    }
  }

  return NextResponse.json({ error: 'Token not found' }, { status: 404 });
}
