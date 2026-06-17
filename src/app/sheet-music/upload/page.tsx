'use client';

import { useState, useEffect, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import {
  ArrowLeft,
  Upload,
  FileText,
  AlertCircle,
  Loader2,
  Check,
} from 'lucide-react';
import FileUpload from '@/components/FileUpload';
import { INSTRUMENT_LABELS, DIFFICULTY_LABELS } from '@/lib/constants';
import { InstrumentType, DifficultyLevel } from '@/generated/prisma/enums';
import { useAuth } from '@/context/AuthContext';
import { UserRole } from '@/lib/types';

interface Lesson {
  id: number;
  title: string;
  course: {
    id: number;
    title: string;
  };
}

function UploadContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user } = useAuth();
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    instrument: '',
    difficulty: '',
    pdfUrl: '',
    pageCount: 1,
    lessonId: '',
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [lessons, setLessons] = useState<Lesson[]>([]);
  const [isEditing, setIsEditing] = useState(false);
  const [loading, setLoading] = useState(true);

  const editId = searchParams.get('id');

  useEffect(() => {
    if (user?.role !== UserRole.TEACHER) {
      router.push('/sheet-music');
      return;
    }

    fetchLessons();

    if (editId) {
      setIsEditing(true);
      fetchSheetMusic(parseInt(editId));
    } else {
      setLoading(false);
    }
  }, [user, editId]);

  const fetchLessons = async () => {
    try {
      const response = await fetch('/api/teacher/lessons');
      if (response.ok) {
        const data = await response.json();
        setLessons(data);
      }
    } catch (error) {
      console.error('Error fetching lessons:', error);
    }
  };

  const fetchSheetMusic = async (id: number) => {
    try {
      const response = await fetch(`/api/sheet-music/${id}`);
      if (response.ok) {
        const data = await response.json();
        setFormData({
          title: data.title,
          description: data.description || '',
          instrument: data.instrument,
          difficulty: data.difficulty,
          pdfUrl: data.pdfUrl,
          pageCount: data.pageCount,
          lessonId: data.lessonId?.toString() || '',
        });
      }
    } catch (error) {
      console.error('Error fetching sheet music:', error);
    } finally {
      setLoading(false);
    }
  };

  const validateForm = (): boolean => {
    const newErrors: Record<string, string> = {};

    if (!formData.title.trim()) {
      newErrors.title = '请输入乐谱标题';
    }

    if (!formData.instrument) {
      newErrors.instrument = '请选择乐器类型';
    }

    if (!formData.difficulty) {
      newErrors.difficulty = '请选择难度等级';
    }

    if (!formData.pdfUrl) {
      newErrors.pdfUrl = '请上传 PDF 文件';
    }

    if (!formData.pageCount || formData.pageCount < 1) {
      newErrors.pageCount = '请输入有效的页数';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!validateForm()) return;

    try {
      setIsSubmitting(true);

      const payload = {
        title: formData.title,
        description: formData.description || undefined,
        instrument: formData.instrument as InstrumentType,
        difficulty: formData.difficulty as DifficultyLevel,
        pdfUrl: formData.pdfUrl,
        pageCount: parseInt(formData.pageCount.toString()),
        lessonId: formData.lessonId ? parseInt(formData.lessonId) : undefined,
      };

      const url = isEditing ? `/api/sheet-music/${editId}` : '/api/sheet-music';
      const method = isEditing ? 'PUT' : 'POST';

      const response = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      if (response.ok) {
        const data = await response.json();
        router.push(`/sheet-music/${data.id}`);
      } else {
        const errorData = await response.json();
        setErrors({ submit: errorData.error || '保存失败，请稍后重试' });
      }
    } catch (error) {
      console.error('Error saving sheet music:', error);
      setErrors({ submit: '保存失败，请稍后重试' });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handlePdfUpload = (url: string) => {
    setFormData((prev) => ({ ...prev, pdfUrl: url }));
    if (errors.pdfUrl) {
      setErrors((prev) => ({ ...prev, pdfUrl: '' }));
    }
  };

  const handleInputChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>
  ) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: '' }));
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="w-8 h-8 text-indigo-600 animate-spin" />
      </div>
    );
  }

  if (user?.role !== UserRole.TEACHER) {
    return null;
  }

  return (
    <div className="min-h-screen bg-gray-50 py-12">
      <div className="container-custom max-w-3xl">
        <div className="mb-8">
          <Link
            href="/sheet-music"
            className="inline-flex items-center gap-2 text-gray-600 hover:text-gray-900 mb-4 transition-colors"
          >
            <ArrowLeft className="w-5 h-5" />
            返回乐谱库
          </Link>
          <h1 className="text-3xl font-bold text-gray-900">
            {isEditing ? '编辑乐谱' : '上传乐谱'}
          </h1>
          <p className="text-gray-600 mt-2">
            {isEditing ? '修改乐谱信息' : '分享你的乐谱资源，帮助更多学习者'}
          </p>
        </div>

        <form onSubmit={handleSubmit} className="card p-8 space-y-6">
          {errors.submit && (
            <div className="p-4 bg-red-50 border border-red-200 rounded-lg flex items-center gap-3">
              <AlertCircle className="w-5 h-5 text-red-500 flex-shrink-0" />
              <p className="text-red-700">{errors.submit}</p>
            </div>
          )}

          <div>
            <label htmlFor="title" className="block text-sm font-medium text-gray-700 mb-2">
              标题 <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              id="title"
              name="title"
              value={formData.title}
              onChange={handleInputChange}
              placeholder="输入乐谱标题"
              className={`form-input ${errors.title ? 'border-red-500 focus:ring-red-500' : ''}`}
            />
            {errors.title && (
              <p className="mt-1 text-sm text-red-500">{errors.title}</p>
            )}
          </div>

          <div>
            <label htmlFor="description" className="block text-sm font-medium text-gray-700 mb-2">
              描述
            </label>
            <textarea
              id="description"
              name="description"
              value={formData.description}
              onChange={handleInputChange}
              placeholder="输入乐谱描述（可选）"
              rows={4}
              className="form-input resize-none"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label htmlFor="instrument" className="block text-sm font-medium text-gray-700 mb-2">
                乐器类型 <span className="text-red-500">*</span>
              </label>
              <select
                id="instrument"
                name="instrument"
                value={formData.instrument}
                onChange={handleInputChange}
                className={`form-input ${errors.instrument ? 'border-red-500 focus:ring-red-500' : ''}`}
              >
                <option value="">请选择乐器</option>
                {Object.entries(INSTRUMENT_LABELS).map(([key, label]) => (
                  <option key={key} value={key}>
                    {label}
                  </option>
                ))}
              </select>
              {errors.instrument && (
                <p className="mt-1 text-sm text-red-500">{errors.instrument}</p>
              )}
            </div>

            <div>
              <label htmlFor="difficulty" className="block text-sm font-medium text-gray-700 mb-2">
                难度等级 <span className="text-red-500">*</span>
              </label>
              <select
                id="difficulty"
                name="difficulty"
                value={formData.difficulty}
                onChange={handleInputChange}
                className={`form-input ${errors.difficulty ? 'border-red-500 focus:ring-red-500' : ''}`}
              >
                <option value="">请选择难度</option>
                {Object.entries(DIFFICULTY_LABELS).map(([key, label]) => (
                  <option key={key} value={key}>
                    {label}
                  </option>
                ))}
              </select>
              {errors.difficulty && (
                <p className="mt-1 text-sm text-red-500">{errors.difficulty}</p>
              )}
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              PDF 文件 <span className="text-red-500">*</span>
            </label>
            <FileUpload
              accept="application/pdf"
              onUpload={handlePdfUpload}
              maxSize={50 * 1024 * 1024}
            />
            {formData.pdfUrl && (
              <div className="mt-3 p-3 bg-green-50 border border-green-200 rounded-lg flex items-center gap-2">
                <Check className="w-5 h-5 text-green-600" />
                <span className="text-sm text-green-700">PDF 已上传</span>
              </div>
            )}
            {errors.pdfUrl && (
              <p className="mt-1 text-sm text-red-500">{errors.pdfUrl}</p>
            )}
          </div>

          <div>
            <label htmlFor="pageCount" className="block text-sm font-medium text-gray-700 mb-2">
              页数 <span className="text-red-500">*</span>
            </label>
            <input
              type="number"
              id="pageCount"
              name="pageCount"
              min={1}
              value={formData.pageCount}
              onChange={handleInputChange}
              placeholder="输入页数"
              className={`form-input ${errors.pageCount ? 'border-red-500 focus:ring-red-500' : ''}`}
            />
            {errors.pageCount && (
              <p className="mt-1 text-sm text-red-500">{errors.pageCount}</p>
            )}
          </div>

          <div>
            <label htmlFor="lessonId" className="block text-sm font-medium text-gray-700 mb-2">
              关联课时（可选）
            </label>
            <select
              id="lessonId"
              name="lessonId"
              value={formData.lessonId}
              onChange={handleInputChange}
              className="form-input"
            >
              <option value="">不关联课时</option>
              {lessons.map((lesson) => (
                <option key={lesson.id} value={lesson.id}>
                  {lesson.course.title} - {lesson.title}
                </option>
              ))}
            </select>
          </div>

          <div className="flex justify-end gap-4 pt-4 border-t border-gray-200">
            <Link
              href="/sheet-music"
              className="px-6 py-3 text-gray-700 hover:bg-gray-100 rounded-lg transition-colors font-medium"
            >
              取消
            </Link>
            <button
              type="submit"
              disabled={isSubmitting}
              className="btn-primary px-8 py-3 flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" />
                  保存中...
                </>
              ) : (
                <>
                  <Upload className="w-5 h-5" />
                  {isEditing ? '保存修改' : '上传乐谱'}
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default function Page() {
  return (
    <Suspense fallback={<div className="flex items-center justify-center min-h-screen">加载中...</div>}>
      <UploadContent />
    </Suspense>
  );
}
