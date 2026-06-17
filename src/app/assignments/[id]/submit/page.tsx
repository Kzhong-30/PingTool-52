'use client';

import { useState, useEffect } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { FileText, Upload, ArrowLeft, Clock, AlertCircle, CheckCircle, Star, MessageSquare, Send } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { Assignment, Submission } from '@/lib/types';
import { STATUS_LABELS, STATUS_COLORS } from '@/lib/constants';
import FileUpload from '@/components/FileUpload';

interface AssignmentWithSubmission extends Assignment {
  course: { id: number; title: string; teacher: { id: number; name: string } };
  lesson: { id: number; title: string };
  submission: Submission | null;
}

export default function SubmitAssignmentPage() {
  const { user, isLoading } = useAuth();
  const router = useRouter();
  const params = useParams();
  const [assignment, setAssignment] = useState<AssignmentWithSubmission | null>(null);
  const [isLoadingAssignment, setIsLoadingAssignment] = useState(true);
  const [fileUrl, setFileUrl] = useState('');
  const [fileName, setFileName] = useState('');
  const [fileType, setFileType] = useState('');
  const [comment, setComment] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (!isLoading && !user) {
      router.push('/login');
    }
  }, [user, isLoading, router]);

  useEffect(() => {
    if (user && params.id) {
      fetchAssignment();
    }
  }, [user, params.id]);

  useEffect(() => {
    if (assignment?.submission) {
      setComment(assignment.submission.comment || '');
    }
  }, [assignment]);

  const fetchAssignment = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`/api/assignments/${params.id}`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      
      if (response.ok) {
        const data = await response.json();
        setAssignment(data);
      } else {
        const error = await response.json();
        alert(error.error || '获取作业详情失败');
        router.push('/assignments');
      }
    } catch (error) {
      console.error('获取作业详情失败:', error);
    } finally {
      setIsLoadingAssignment(false);
    }
  };

  const handleFileUpload = (url: string) => {
    setFileUrl(url);
    const pathParts = url.split('/');
    const filename = pathParts[pathParts.length - 1] || 'submitted-file';
    setFileName(filename);
    const ext = filename.split('.').pop()?.toLowerCase() || '';
    let detectedType = 'application/octet-stream';
    if (url.includes('/video/')) {
      detectedType = 'video/mp4';
    } else if (url.includes('/audio/')) {
      detectedType = 'audio/mpeg';
    } else if (url.includes('/pdf/') || ext === 'pdf') {
      detectedType = 'application/pdf';
    } else if (url.includes('/image/') || ['jpg', 'jpeg', 'png', 'gif', 'webp', 'svg', 'bmp', 'tiff'].includes(ext)) {
      detectedType = 'image/' + (ext === 'jpg' ? 'jpeg' : ext);
    }
    setFileType(detectedType);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!fileUrl) {
      alert('请先上传文件');
      return;
    }
    
    if (!assignment) return;
    
    setIsSubmitting(true);
    
    try {
      const token = localStorage.getItem('token');
      const response = await fetch('/api/submissions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          assignmentId: assignment.id,
          fileUrl,
          fileName,
          fileType,
          comment,
        }),
      });
      
      if (response.ok) {
        alert('提交成功！');
        router.push('/assignments');
      } else {
        const error = await response.json();
        alert(error.error || '提交失败');
      }
    } catch (error) {
      console.error('提交失败:', error);
      alert('提交失败，请稍后重试');
    } finally {
      setIsSubmitting(false);
    }
  };

  const formatDate = (date: string | Date | null) => {
    if (!date) return '无截止日期';
    return new Date(date).toLocaleDateString('zh-CN', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  if (isLoading || isLoadingAssignment) {
    return <div className="flex items-center justify-center min-h-screen">加载中...</div>;
  }

  if (!assignment) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="text-center py-16">
          <AlertCircle className="w-16 h-16 text-red-400 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-gray-900 mb-2">作业不存在</h3>
          <p className="text-gray-500 mb-6">找不到您要查看的作业</p>
          <button
            onClick={() => router.push('/assignments')}
            className="px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-medium"
          >
            返回作业列表
          </button>
        </div>
      </div>
    );
  }

  const isGraded = assignment.submission?.status === 'GRADED';
  const isSubmitted = assignment.submission?.status === 'SUBMITTED';

  return (
    <div className="container mx-auto px-4 py-8">
      <button
        onClick={() => router.push('/assignments')}
        className="flex items-center gap-2 text-gray-600 hover:text-gray-900 mb-6 transition-colors"
      >
        <ArrowLeft className="w-5 h-5" />
        返回作业列表
      </button>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
            <div className="flex items-start justify-between mb-6">
              <div>
                <h1 className="text-2xl font-bold text-gray-900 mb-2">
                  {assignment.title}
                </h1>
                <p className="text-gray-600">{assignment.course.title}</p>
              </div>
              {assignment.submission && (
                <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium ${STATUS_COLORS[assignment.submission.status]}`}>
                  {assignment.submission.status === 'GRADED' ? <CheckCircle className="w-4 h-4" /> : <AlertCircle className="w-4 h-4" />}
                  {STATUS_LABELS[assignment.submission.status]}
                </span>
              )}
            </div>

            <div className="grid grid-cols-2 gap-4 mb-6">
              <div className="p-4 bg-gray-50 rounded-lg">
                <p className="text-sm text-gray-500 mb-1">课时</p>
                <p className="font-medium text-gray-900">{assignment.lesson.title}</p>
              </div>
              <div className="p-4 bg-gray-50 rounded-lg">
                <p className="text-sm text-gray-500 mb-1">授课教师</p>
                <p className="font-medium text-gray-900">{assignment.course.teacher.name}</p>
              </div>
            </div>

            <div className="flex items-center gap-2 p-4 bg-yellow-50 border border-yellow-200 rounded-lg mb-6">
              <Clock className="w-5 h-5 text-yellow-600" />
              <span className="text-yellow-800">
                截止日期: <strong>{formatDate(assignment.dueDate)}</strong>
              </span>
            </div>

            <div className="mb-6">
              <h3 className="text-lg font-medium text-gray-900 mb-3">作业描述</h3>
              <div className="p-4 bg-gray-50 rounded-lg">
                <p className="text-gray-700 whitespace-pre-wrap">{assignment.description}</p>
              </div>
            </div>

            {isGraded && assignment.submission && (
              <div className="p-6 bg-green-50 border border-green-200 rounded-lg">
                <h3 className="text-lg font-medium text-green-900 mb-4 flex items-center gap-2">
                  <Star className="w-5 h-5 text-yellow-500" />
                  评分结果
                </h3>
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="text-green-800">分数</span>
                    <span className="text-3xl font-bold text-green-600">
                      {assignment.submission.grade}/100
                    </span>
                  </div>
                  {assignment.submission.feedback && (
                    <div className="p-4 bg-white rounded-lg">
                      <p className="text-sm font-medium text-gray-700 mb-2">教师反馈</p>
                      <p className="text-gray-600">{assignment.submission.feedback}</p>
                    </div>
                  )}
                </div>
              </div>
            )}

            {isSubmitted && assignment.submission && !isGraded && (
              <div className="p-6 bg-blue-50 border border-blue-200 rounded-lg">
                <h3 className="text-lg font-medium text-blue-900 mb-4 flex items-center gap-2">
                  <Clock className="w-5 h-5" />
                  已提交，等待评分
                </h3>
                <p className="text-blue-700">
                  您的作业已成功提交，请耐心等待教师评分。
                </p>
              </div>
            )}
          </div>

          {assignment.submission?.fileUrl && (
            <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
              <h3 className="text-lg font-medium text-gray-900 mb-4">已提交的文件</h3>
              <div className="p-4 bg-gray-50 rounded-lg">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <FileText className="w-8 h-8 text-gray-400" />
                    <div>
                      <p className="font-medium text-gray-900">{assignment.submission.fileName}</p>
                      <p className="text-sm text-gray-500">
                        提交于 {new Date(assignment.submission.submittedAt).toLocaleDateString('zh-CN')}
                      </p>
                    </div>
                  </div>
                  <a
                    href={assignment.submission.fileUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                  >
                    <Upload className="w-5 h-5" />
                    查看
                  </a>
                </div>
                {assignment.submission.comment && (
                  <div className="mt-4 pt-4 border-t border-gray-200">
                    <p className="text-sm font-medium text-gray-700 mb-1">您的评论</p>
                    <p className="text-gray-600">{assignment.submission.comment}</p>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        <div className="space-y-6">
          {!isGraded && (
            <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 sticky top-8">
              <h2 className="text-xl font-bold text-gray-900 mb-6 flex items-center gap-2">
                <Send className="w-6 h-6 text-blue-600" />
                提交作业
              </h2>
              
              <form onSubmit={handleSubmit} className="space-y-6">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-3">
                    上传文件 (音频/视频/PDF/图片) <span className="text-red-500">*</span>
                  </label>
                  <FileUpload
                    accept="audio/*,video/*,application/pdf,image/*"
                    onUpload={handleFileUpload}
                    maxSize={500 * 1024 * 1024}
                  />
                  {fileUrl && (
                    <p className="mt-2 text-sm text-green-600 flex items-center gap-1">
                      <CheckCircle className="w-4 h-4" />
                      文件已上传
                    </p>
                  )}
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    <MessageSquare className="w-4 h-4 inline mr-1" />
                    评论 (可选)
                  </label>
                  <textarea
                    value={comment}
                    onChange={(e) => setComment(e.target.value)}
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent min-h-[120px]"
                    placeholder="添加您的评论或说明..."
                  />
                </div>

                <button
                  type="submit"
                  disabled={isSubmitting || !fileUrl}
                  className="w-full px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-medium disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                >
                  {isSubmitting ? (
                    '提交中...'
                  ) : (
                    <>
                      <Send className="w-5 h-5" />
                      提交作业
                    </>
                  )}
                </button>
              </form>
            </div>
          )}

          {isGraded && (
            <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 sticky top-8">
              <div className="text-center">
                <CheckCircle className="w-16 h-16 text-green-500 mx-auto mb-4" />
                <h3 className="text-xl font-bold text-gray-900 mb-2">作业已评分</h3>
                <p className="text-gray-600 mb-6">
                  您的作业已经过教师评分，感谢您的努力！
                </p>
                <button
                  onClick={() => router.push('/assignments')}
                  className="w-full px-6 py-3 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition-colors font-medium"
                >
                  返回作业列表
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
