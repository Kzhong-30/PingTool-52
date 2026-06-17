'use client';

import { useState, useEffect } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { FileText, Download, Play, MessageSquare, Star, ArrowLeft, FileAudio, FileVideo, CheckCircle, AlertCircle, Image } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { Submission, AssignmentStatus } from '@/lib/types';
import { STATUS_LABELS, STATUS_COLORS } from '@/lib/constants';

interface SubmissionWithRelations extends Submission {
  student: { id: number; name: string; email: string; avatarUrl: string | null };
  assignment: {
    id: number;
    title: string;
    description: string;
    course: { id: number; title: string };
    lesson: { id: number; title: string };
  };
  gradedBy: { id: number; name: string } | null;
}

export default function GradeSubmissionPage() {
  const { user, isLoading } = useAuth();
  const router = useRouter();
  const params = useParams();
  const [submission, setSubmission] = useState<SubmissionWithRelations | null>(null);
  const [isLoadingSubmission, setIsLoadingSubmission] = useState(true);
  const [gradeForm, setGradeForm] = useState({
    grade: '',
    feedback: '',
    status: 'GRADED' as 'GRADED' | 'RESUBMIT',
  });
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (!isLoading && !user) {
      router.push('/login');
    }
  }, [user, isLoading, router]);

  useEffect(() => {
    if (user && params.id) {
      fetchSubmission();
    }
  }, [user, params.id]);

  useEffect(() => {
    if (submission) {
      setGradeForm({
        grade: submission.grade?.toString() || '',
        feedback: submission.feedback || '',
        status: submission.status === 'RESUBMIT' ? 'RESUBMIT' : 'GRADED',
      });
    }
  }, [submission]);

  const fetchSubmission = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`/api/teacher/submissions`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      
      if (response.ok) {
        const data = await response.json();
        const found = data.find((s: SubmissionWithRelations) => s.id === parseInt(params.id as string));
        setSubmission(found || null);
      }
    } catch (error) {
      console.error('获取提交详情失败:', error);
    } finally {
      setIsLoadingSubmission(false);
    }
  };

  const handleGradeSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!submission) return;
    
    setIsSubmitting(true);
    
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`/api/teacher/submissions/${submission.id}/grade`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(gradeForm),
      });
      
      if (response.ok) {
        const updated = await response.json();
        setSubmission(updated);
        alert('评分成功！');
      } else {
        const error = await response.json();
        alert(error.error || '评分失败');
      }
    } catch (error) {
      console.error('评分失败:', error);
      alert('评分失败，请稍后重试');
    } finally {
      setIsSubmitting(false);
    }
  };

  const formatDate = (date: string | Date) => {
    return new Date(date).toLocaleDateString('zh-CN', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const getFileIcon = () => {
    if (!submission) return <FileText className="w-8 h-8" />;
    if (submission.fileType.startsWith('video/')) {
      return <FileVideo className="w-8 h-8" />;
    }
    if (submission.fileType.startsWith('audio/')) {
      return <FileAudio className="w-8 h-8" />;
    }
    return <FileText className="w-8 h-8" />;
  };

  const renderMediaPlayer = () => {
    if (!submission) return null;
    
    if (submission.fileType.startsWith('video/')) {
      return (
        <video
          src={submission.fileUrl}
          controls
          className="w-full max-h-96 rounded-lg bg-black"
        >
          您的浏览器不支持视频播放
        </video>
      );
    }
    
    if (submission.fileType.startsWith('audio/')) {
      return (
        <div className="p-6 bg-gray-50 rounded-lg">
          <div className="flex items-center gap-4 mb-4">
            <div className="p-4 bg-blue-100 text-blue-600 rounded-full">
              <FileAudio className="w-12 h-12" />
            </div>
            <div>
              <p className="font-medium text-gray-900">{submission.fileName}</p>
              <p className="text-sm text-gray-500">音频文件</p>
            </div>
          </div>
          <audio
            src={submission.fileUrl}
            controls
            className="w-full"
          >
            您的浏览器不支持音频播放
          </audio>
        </div>
      );
    }
    
    if (submission.fileType === 'application/pdf') {
      return (
        <div className="space-y-4">
          <iframe
            src={submission.fileUrl}
            className="w-full h-96 rounded-lg border border-gray-200"
            title={submission.fileName}
          />
          <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
            <div className="flex items-center gap-4">
              <div className="p-4 bg-red-100 text-red-600 rounded-full">
                <FileText className="w-8 h-8" />
              </div>
              <div>
                <p className="font-medium text-gray-900">{submission.fileName}</p>
                <p className="text-sm text-gray-500">PDF 文档</p>
              </div>
            </div>
            <a
              href={submission.fileUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
            >
              <Download className="w-5 h-5" />
              下载文件
            </a>
          </div>
        </div>
      );
    }

    if (submission.fileType.startsWith('image/')) {
      return (
        <div className="space-y-4">
          <img
            src={submission.fileUrl}
            alt={submission.fileName}
            className="w-full max-h-96 rounded-lg object-contain"
          />
          <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
            <div className="flex items-center gap-4">
              <div className="p-4 bg-green-100 text-green-600 rounded-full">
                <Image className="w-8 h-8" />
              </div>
              <div>
                <p className="font-medium text-gray-900">{submission.fileName}</p>
                <p className="text-sm text-gray-500">图片文件</p>
              </div>
            </div>
            <a
              href={submission.fileUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
            >
              <Download className="w-5 h-5" />
              下载文件
            </a>
          </div>
        </div>
      );
    }

    return (
      <div className="p-6 bg-gray-50 rounded-lg">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className="p-4 bg-gray-100 text-gray-600 rounded-full">
              {getFileIcon()}
            </div>
            <div>
              <p className="font-medium text-gray-900">{submission.fileName}</p>
              <p className="text-sm text-gray-500">{submission.fileType}</p>
            </div>
          </div>
          <a
            href={submission.fileUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
          >
            <Download className="w-5 h-5" />
            下载文件
          </a>
        </div>
      </div>
    );
  };

  if (isLoading || isLoadingSubmission) {
    return <div className="flex items-center justify-center min-h-screen">加载中...</div>;
  }

  if (!submission) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="text-center py-16">
          <AlertCircle className="w-16 h-16 text-red-400 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-gray-900 mb-2">提交不存在</h3>
          <p className="text-gray-500 mb-6">找不到您要查看的提交记录</p>
          <button
            onClick={() => router.push('/teacher/submissions')}
            className="px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-medium"
          >
            返回提交列表
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-8">
      <button
        onClick={() => router.push('/teacher/submissions')}
        className="flex items-center gap-2 text-gray-600 hover:text-gray-900 mb-6 transition-colors"
      >
        <ArrowLeft className="w-5 h-5" />
        返回提交列表
      </button>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
            <div className="flex items-start justify-between mb-6">
              <div>
                <h1 className="text-2xl font-bold text-gray-900 mb-2">
                  {submission.assignment.title}
                </h1>
                <p className="text-gray-600">{submission.assignment.course.title}</p>
              </div>
              <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium ${STATUS_COLORS[submission.status]}`}>
                {submission.status === 'GRADED' ? <CheckCircle className="w-4 h-4" /> : <AlertCircle className="w-4 h-4" />}
                {STATUS_LABELS[submission.status]}
              </span>
            </div>

            <div className="flex items-center gap-4 p-4 bg-blue-50 rounded-lg mb-6">
              <div className="w-12 h-12 rounded-full bg-blue-100 flex items-center justify-center">
                <span className="text-blue-600 font-medium text-lg">
                  {submission.student.name.charAt(0)}
                </span>
              </div>
              <div>
                <p className="font-medium text-gray-900">{submission.student.name}</p>
                <p className="text-sm text-gray-600">{submission.student.email}</p>
                <p className="text-sm text-gray-500">提交于 {formatDate(submission.submittedAt)}</p>
              </div>
            </div>

            <div className="mb-6">
              <h3 className="text-lg font-medium text-gray-900 mb-3">作业描述</h3>
              <p className="text-gray-600 bg-gray-50 p-4 rounded-lg">
                {submission.assignment.description}
              </p>
            </div>

            <div>
              <h3 className="text-lg font-medium text-gray-900 mb-3">提交的文件</h3>
              {renderMediaPlayer()}
            </div>

            {submission.comment && (
              <div className="mt-6">
                <h3 className="text-lg font-medium text-gray-900 mb-3 flex items-center gap-2">
                  <MessageSquare className="w-5 h-5" />
                  学生评论
                </h3>
                <div className="p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
                  <p className="text-gray-700">{submission.comment}</p>
                </div>
              </div>
            )}
          </div>

          {submission.status === 'GRADED' && submission.gradedBy && (
            <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
              <h3 className="text-lg font-medium text-gray-900 mb-4">已有的评分</h3>
              <div className="space-y-4">
                <div className="flex items-center justify-between p-4 bg-green-50 rounded-lg">
                  <span className="text-gray-700">分数</span>
                  <span className="flex items-center gap-2 text-2xl font-bold text-green-600">
                    <Star className="w-6 h-6 text-yellow-500" />
                    {submission.grade}/100
                  </span>
                </div>
                {submission.feedback && (
                  <div className="p-4 bg-gray-50 rounded-lg">
                    <p className="text-sm font-medium text-gray-700 mb-2">反馈意见</p>
                    <p className="text-gray-600">{submission.feedback}</p>
                  </div>
                )}
                <p className="text-sm text-gray-500">
                  由 {submission.gradedBy.name} 评分于 {submission.gradedAt ? formatDate(submission.gradedAt) : ''}
                </p>
              </div>
            </div>
          )}
        </div>

        <div className="space-y-6">
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 sticky top-8">
            <h2 className="text-xl font-bold text-gray-900 mb-6 flex items-center gap-2">
              <Star className="w-6 h-6 text-yellow-500" />
              评分
            </h2>
            
            <form onSubmit={handleGradeSubmit} className="space-y-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  分数 (0-100) <span className="text-red-500">*</span>
                </label>
                <input
                  type="number"
                  min="0"
                  max="100"
                  value={gradeForm.grade}
                  onChange={(e) => setGradeForm({ ...gradeForm, grade: e.target.value })}
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-lg"
                  placeholder="输入分数"
                  required
                />
                <div className="mt-2">
                  <input
                    type="range"
                    min="0"
                    max="100"
                    value={gradeForm.grade || 0}
                    onChange={(e) => setGradeForm({ ...gradeForm, grade: e.target.value })}
                    className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  状态 <span className="text-red-500">*</span>
                </label>
                <select
                  value={gradeForm.status}
                  onChange={(e) => setGradeForm({ ...gradeForm, status: e.target.value as 'GRADED' | 'RESUBMIT' })}
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  required
                >
                  <option value="GRADED">已评分</option>
                  <option value="RESUBMIT">需重新提交</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  反馈意见
                </label>
                <textarea
                  value={gradeForm.feedback}
                  onChange={(e) => setGradeForm({ ...gradeForm, feedback: e.target.value })}
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent min-h-[150px]"
                  placeholder="输入您的反馈意见，帮助学生改进..."
                />
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-medium disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
              >
                {isSubmitting ? (
                  '提交中...'
                ) : (
                  <>
                    <CheckCircle className="w-5 h-5" />
                    提交评分
                  </>
                )}
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
