import { NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { getDb } from '@/lib/db';

export async function GET() {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const db = getDb();
  const companies = db.prepare(`
    SELECT c.* FROM companies c
    JOIN user_companies uc ON uc.company_id=c.id
    WHERE uc.user_id=? AND c.is_active=1
  `).all(session.userId) as any[];

  return NextResponse.json({ ...session, companies });
}
