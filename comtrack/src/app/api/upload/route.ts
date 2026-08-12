import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { getDb } from '@/lib/db';
import { v4 as uuidv4 } from 'uuid';
import { writeFile, mkdir } from 'fs/promises';
import path from 'path';

const ALLOWED_TYPES = ['application/pdf', 'image/jpeg', 'image/jpg', 'image/png'];
const MAX_SIZE = 10 * 1024 * 1024; // 10MB

export async function POST(req: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const formData = await req.formData();
  const file = formData.get('file') as File | null;
  const company_id = formData.get('company_id') as string;
  const document_type = formData.get('document_type') as string;
  const related_module = formData.get('related_module') as string;
  const related_id = formData.get('related_id') as string;

  if (!file) return NextResponse.json({ error: 'No file provided' }, { status: 400 });
  if (!ALLOWED_TYPES.includes(file.type)) {
    return NextResponse.json({ error: 'Invalid file type. Only PDF, JPG, PNG allowed.' }, { status: 400 });
  }
  if (file.size > MAX_SIZE) {
    return NextResponse.json({ error: 'File too large. Max 10MB.' }, { status: 400 });
  }

  const uploadDir = path.join(process.cwd(), 'public', 'uploads', company_id || 'general');
  await mkdir(uploadDir, { recursive: true });

  const ext = file.name.split('.').pop();
  const filename = `${uuidv4()}.${ext}`;
  const filepath = path.join(uploadDir, filename);
  const fileUrl = `/uploads/${company_id || 'general'}/${filename}`;

  const buffer = Buffer.from(await file.arrayBuffer());
  await writeFile(filepath, buffer);

  // Save to documents table
  const db = getDb();
  const docId = uuidv4();
  db.prepare(`INSERT INTO documents (id,company_id,document_type,document_name,file_path,file_url,related_module,related_id,uploaded_by)
    VALUES (?,?,?,?,?,?,?,?,?)`).run(
    docId, company_id, document_type || 'Other', file.name, filepath, fileUrl,
    related_module, related_id, session.username
  );

  return NextResponse.json({ id: docId, file_url: fileUrl, document_name: file.name }, { status: 201 });
}
