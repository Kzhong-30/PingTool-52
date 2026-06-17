'use client';

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  ArrowLeft,
  FileText,
  User,
  Calendar,
  BookOpen,
  Music2,
  Guitar,
  Piano,
  Drum,
  Wind,
  Mic,
  Loader2,
  AlertCircle,
  Edit3,
  Trash2,
} from 'lucide-react';
import SheetMusicViewer from '@/components/SheetMusicViewer';
import { INSTRUMENT_LABELS, DIFFICULTY_LABELS } from '@/lib/constants';
import { InstrumentType, DifficultyLevel } from '@/generated/prisma/enums';
import { useAuth } from '@/context/AuthContext';
import { SheetMusicWithAnnotations } from '@/lib/types';

const INSTRUMENT_ICONS: Record<string, any> = {
  GUITAR: Guitar,
  PIANO: Piano,
  VIOLIN: Music2,
  DRUMS: Drum,
  FLUTE: Wind,
  SAXOPHONE: Wind,
  TRUMPET: Wind,
  CLARINET: Wind,
  VOICE: Mic,
  OTHER: Music2,
};

const DIFFICULTY_COLORS: Record<string, string> = {
  BEGINNER: 'bg-emerald-100 text-emerald-700',
  INTERMEDIATE: 'bg-amber-100 text-amber-700',
  ADVANCED: 'bg-red-100 text-red-700',
};

export default function SheetMusicDetailPage() {
  const params = useParams();
  const router = useRouter();
  const { user } = useAuth();
  const [sheetMusic, setSheetMusic] = useState<SheetMusicWithAnnotations | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showSidebar, setShowSidebar] = useState(true);

  const sheetMusicId = parseInt(params.id as string);

  useEffect(() => {
    if (sheetMusicId) {
      fetchSheetMusic();
    }
  }, [sheetMusicId]);

  const fetchSheetMusic = async () => {
    try {
      setLoading(true);
      const response = await fetch(`/api/sheet-music/${sheetMusicId}`);
      if (response.ok) {
        const data = await response.json();
        setSheetMusic(data);
      } else if (response.status === 404) {
        setError('乐谱未找到');
      } else {
        setError('加载乐谱失败');
      }
    } catch (error) {
      console.error('Error fetching sheet music:', error);
      setError('加载乐谱失败');
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async () => {
    if (!confirm('确定要删除这份乐谱吗？此操作不可撤销。')) return;

    try {
      const response = await fetch(`/api/sheet-music/${sheetMusicId}`, {
        method: 'DELETE',
      });

      if (response.ok) {
        router.push('/sheet-music');
      }
    } catch (error) {
      console.error('Error deleting sheet music:', error);
    }
  };

  const getInstrumentIcon = (instrument: string) => {
    return INSTRUMENT_ICONS[instrument] || Music2;
  };

  const formatDate = (date: Date | string) => {
    const d = date instanceof Date ? date : new Date(date);
    return d.toLocaleDateString('zh-CN', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="w-8 h-8 text-indigo-600 animate-spin" />
      </div>
    );
  }

  if (error || !sheetMusic) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <AlertCircle className="w-12 h-12 text-red-500 mx-auto mb-4" />
          <h2 className="text-xl font-semibold text-gray-900 mb-2">{error || '乐谱未找到'}</h2>
          <Link href="/sheet-music" className="btn-primary inline-flex items-center gap-2">
            <ArrowLeft className="w-4 h-4" />
            返回乐谱库
          </Link>
        </div>
      </div>
    );
  }

  const InstrumentIcon = getInstrumentIcon(sheetMusic.instrument);
  const isOwner = user?.id === sheetMusic.uploaderId;

  return (
    <div className="min-h-screen bg-gray-100 flex flex-col">
      <div className="bg-white border-b border-gray-200 p-4">
        <div className="container-custom flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Link
              href="/sheet-music"
              className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
            >
              <ArrowLeft className="w-5 h-5" />
            </Link>
            <div>
              <h1 className="text-xl font-semibold text-gray-900">{sheetMusic.title}</h1>
              <div className="flex items-center gap-2 text-sm text-gray-500">
                <span>{INSTRUMENT_LABELS[sheetMusic.instrument]}</span>
                <span>·</span>
                <span className={`badge ${DIFFICULTY_COLORS[sheetMusic.difficulty]}`}>
                  {DIFFICULTY_LABELS[sheetMusic.difficulty]}
                </span>
              </div>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setShowSidebar(!showSidebar)}
              className={`p-2 rounded-lg transition-colors ${
                showSidebar ? 'bg-gray-100' : 'hover:bg-gray-100'
              }`}
              title={showSidebar ? '隐藏信息栏' : '显示信息栏'}
            >
              <BookOpen className="w-5 h-5" />
            </button>
            {isOwner && (
              <>
                <button
                  onClick={() => router.push(`/sheet-music/upload?id=${sheetMusicId}`)}
                  className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
                  title="编辑"
                >
                  <Edit3 className="w-5 h-5" />
                </button>
                <button
                  onClick={handleDelete}
                  className="p-2 hover:bg-red-50 text-red-600 rounded-lg transition-colors"
                  title="删除"
                >
                  <Trash2 className="w-5 h-5" />
                </button>
              </>
            )}
          </div>
        </div>
      </div>

      <div className="flex flex-1 overflow-hidden">
        <div className={`flex-1 flex flex-col ${showSidebar ? '' : 'w-full'}`}>
          <SheetMusicViewer
            pdfUrl={sheetMusic.pdfUrl}
            sheetMusicId={sheetMusicId}
            pageCount={sheetMusic.pageCount}
            readOnly={!user}
          />
        </div>

        {showSidebar && (
          <div className="w-80 bg-white border-l border-gray-200 overflow-auto">
            <div className="p-6">
              <div className="mb-6">
                <h2 className="text-lg font-semibold text-gray-900 mb-4">乐谱信息</h2>

                <div className="space-y-4">
                  <div className="flex items-start gap-3">
                    <div className="p-2 bg-rose-100 text-rose-600 rounded-lg">
                      <InstrumentIcon className="w-5 h-5" />
                    </div>
                    <div>
                      <p className="text-sm text-gray-500">乐器</p>
                      <p className="font-medium text-gray-900">
                        {INSTRUMENT_LABELS[sheetMusic.instrument]}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-start gap-3">
                    <div className="p-2 bg-amber-100 text-amber-600 rounded-lg">
                      <BookOpen className="w-5 h-5" />
                    </div>
                    <div>
                      <p className="text-sm text-gray-500">难度</p>
                      <p className="font-medium text-gray-900">
                        <span className={`badge ${DIFFICULTY_COLORS[sheetMusic.difficulty]}`}>
                          {DIFFICULTY_LABELS[sheetMusic.difficulty]}
                        </span>
                      </p>
                    </div>
                  </div>

                  <div className="flex items-start gap-3">
                    <div className="p-2 bg-blue-100 text-blue-600 rounded-lg">
                      <FileText className="w-5 h-5" />
                    </div>
                    <div>
                      <p className="text-sm text-gray-500">页数</p>
                      <p className="font-medium text-gray-900">{sheetMusic.pageCount} 页</p>
                    </div>
                  </div>

                  <div className="flex items-start gap-3">
                    <div className="p-2 bg-green-100 text-green-600 rounded-lg">
                      <User className="w-5 h-5" />
                    </div>
                    <div>
                      <p className="text-sm text-gray-500">上传者</p>
                      <p className="font-medium text-gray-900">{sheetMusic.uploader.name}</p>
                    </div>
                  </div>

                  <div className="flex items-start gap-3">
                    <div className="p-2 bg-purple-100 text-purple-600 rounded-lg">
                      <Calendar className="w-5 h-5" />
                    </div>
                    <div>
                      <p className="text-sm text-gray-500">上传时间</p>
                      <p className="font-medium text-gray-900">
                        {formatDate(sheetMusic.createdAt)}
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              {sheetMusic.description && (
                <div className="mb-6">
                  <h3 className="font-medium text-gray-900 mb-2">描述</h3>
                  <p className="text-gray-600 text-sm">{sheetMusic.description}</p>
                </div>
              )}

              {sheetMusic.lesson && (
                <div className="mb-6">
                  <h3 className="font-medium text-gray-900 mb-2">关联课程</h3>
                  <Link
                    href={`/courses/${sheetMusic.lesson.course.id}`}
                    className="block p-3 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors"
                  >
                    <p className="text-sm font-medium text-gray-900">
                      {sheetMusic.lesson.course.title}
                    </p>
                    <p className="text-xs text-gray-500 mt-1">
                      课时: {sheetMusic.lesson.title}
                    </p>
                  </Link>
                </div>
              )}

              <div>
                <h3 className="font-medium text-gray-900 mb-2">
                  注释 ({sheetMusic.annotations.length})
                </h3>
                {sheetMusic.annotations.length === 0 ? (
                  <p className="text-sm text-gray-500">暂无注释</p>
                ) : (
                  <div className="space-y-2 max-h-64 overflow-auto">
                    {sheetMusic.annotations.slice(0, 5).map((annotation) => (
                      <div
                        key={annotation.id}
                        className="p-3 bg-gray-50 rounded-lg"
                      >
                        <div className="flex items-center gap-2 mb-1">
                          <div
                            className="w-3 h-3 rounded-full"
                            style={{ backgroundColor: annotation.color }}
                          />
                          <span className="text-xs text-gray-500">
                            第 {annotation.pageNumber} 页 · {annotation.user.name}
                          </span>
                        </div>
                        <p className="text-sm text-gray-700 line-clamp-2">
                          {annotation.text}
                        </p>
                      </div>
                    ))}
                    {sheetMusic.annotations.length > 5 && (
                      <p className="text-sm text-gray-500 text-center pt-2">
                        还有 {sheetMusic.annotations.length - 5} 条注释...
                      </p>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
