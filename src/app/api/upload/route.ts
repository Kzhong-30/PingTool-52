import { NextRequest, NextResponse } from 'next/server';
import { File, IncomingForm } from 'formidable';
import * as fs from 'fs';
import * as path from 'path';
import { Readable } from 'stream';
import { IncomingMessage } from 'http';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

const MAX_FILE_SIZE = 500 * 1024 * 1024;

const ALLOWED_TYPES: Record<string, string[]> = {
  video: ['video/mp4', 'video/webm', 'video/ogg', 'video/quicktime', 'video/x-msvideo', 'video/x-matroska'],
  audio: ['audio/mpeg', 'audio/wav', 'audio/ogg', 'audio/flac', 'audio/aac', 'audio/webm', 'audio/x-m4a'],
  pdf: ['application/pdf'],
  image: ['image/jpeg', 'image/png', 'image/gif', 'image/webp', 'image/svg+xml', 'image/bmp', 'image/tiff'],
};

function getFileType(mimetype: string): string | null {
  for (const [type, mimeTypes] of Object.entries(ALLOWED_TYPES)) {
    if (mimeTypes.includes(mimetype) || mimetype.startsWith(`${type}/`)) {
      return type;
    }
  }
  if (mimetype === 'application/pdf') return 'pdf';
  return null;
}

async function createMockIncomingMessage(
  buffer: Buffer,
  contentType: string
): Promise<IncomingMessage> {
  const stream = new Readable();
  stream.push(buffer);
  stream.push(null);

  const mockReq = stream as unknown as IncomingMessage;
  mockReq.headers = {
    'content-type': contentType,
  };
  mockReq.method = 'POST';
  mockReq.url = '/api/upload';

  return mockReq;
}

export async function POST(request: NextRequest) {
  try {
    const contentType = request.headers.get('content-type') || '';
    if (!contentType.includes('multipart/form-data')) {
      return NextResponse.json(
        { error: '请求必须包含 multipart/form-data 格式' },
        { status: 400 }
      );
    }

    const form = new IncomingForm({
      maxFiles: 1,
      maxFileSize: MAX_FILE_SIZE,
      allowEmptyFiles: false,
      keepExtensions: true,
    });

    const arrayBuffer = await request.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);
    const mockReq = await createMockIncomingMessage(buffer, contentType);

    const [fields, files] = await form.parse(mockReq);

    const fileArray = files.file;
    if (!fileArray || fileArray.length === 0) {
      return NextResponse.json(
        { error: '未找到上传的文件' },
        { status: 400 }
      );
    }

    const file = fileArray[0] as File;
    const mimetype = file.mimetype || '';
    const fileType = getFileType(mimetype);

    if (!fileType) {
      return NextResponse.json(
        { error: `不支持的文件类型: ${mimetype}` },
        { status: 400 }
      );
    }

    if (file.size && file.size > MAX_FILE_SIZE) {
      return NextResponse.json(
        { error: '文件大小超过限制 (最大 500MB)' },
        { status: 400 }
      );
    }

    const uploadDir = path.join(process.cwd(), 'public', 'uploads', fileType);
    
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }

    const originalExtension = path.extname(file.originalFilename || '') || '';
    const timestamp = Date.now();
    const uniqueFilename = `${timestamp}${originalExtension}`;
    const filePath = path.join(uploadDir, uniqueFilename);

    const fileBuffer = fs.readFileSync(file.filepath);
    fs.writeFileSync(filePath, fileBuffer);

    fs.unlinkSync(file.filepath);

    const fileUrl = `/uploads/${fileType}/${uniqueFilename}`;

    return NextResponse.json({
      success: true,
      url: fileUrl,
      type: fileType,
      originalName: file.originalFilename,
      size: file.size,
      mimetype: mimetype,
    });

  } catch (error) {
    console.error('上传文件时出错:', error);
    
    if (error instanceof Error && error.message.includes('maxFileSize')) {
      return NextResponse.json(
        { error: '文件大小超过限制 (最大 500MB)' },
        { status: 400 }
      );
    }

    return NextResponse.json(
      { error: '文件上传失败，请稍后重试' },
      { status: 500 }
    );
  }
}
