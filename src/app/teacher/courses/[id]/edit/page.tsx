"use client";

import { useEffect, useState } from "react";
import { useRouter, useParams } from "next/navigation";
import {
  BookOpen,
  Save,
  ArrowLeft,
  Plus,
  Edit2,
  Trash2,
  ChevronUp,
  ChevronDown,
  Video,
  Music,
  FileText,
  Image,
  X,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import {
  InstrumentType,
  DifficultyLevel,
  Course,
  Lesson,
  Assignment,
} from "@/lib/types";
import {
  INSTRUMENT_LABELS,
  DIFFICULTY_LABELS,
  STATUS_COLORS,
  STATUS_LABELS,
} from "@/lib/constants";
import FileUpload from "@/components/FileUpload";

function getAuthHeaders(): HeadersInit {
  const token = localStorage.getItem("token");
  return {
    "Content-Type": "application/json",
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
}

export default function EditCoursePage() {
  const { user, isLoading } = useAuth();
  const router = useRouter();
  const params = useParams();
  const courseId = parseInt(params.id as string);

  const [course, setCourse] = useState<Course | null>(null);
  const [lessons, setLessons] = useState<Lesson[]>([]);
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [activeTab, setActiveTab] = useState<"info" | "lessons" | "assignments">("info");

  const [formData, setFormData] = useState({
    title: "",
    description: "",
    instrument: InstrumentType.GUITAR,
    difficulty: DifficultyLevel.BEGINNER,
    thumbnailUrl: "",
    price: 0,
    isPublished: false,
  });

  const [lessonForm, setLessonForm] = useState({
    title: "",
    description: "",
    videoUrl: "",
    audioUrl: "",
    duration: 0,
    orderIndex: 0,
  });

  const [editingLesson, setEditingLesson] = useState<Lesson | null>(null);
  const [showLessonForm, setShowLessonForm] = useState(false);

  useEffect(() => {
    if (!isLoading && !user) {
      router.push("/login");
    }
  }, [user, isLoading, router]);

  useEffect(() => {
    if (!user || isNaN(courseId)) return;

    const fetchCourse = async () => {
      try {
        const res = await fetch(`/api/teacher/courses/${courseId}`, {
          headers: getAuthHeaders(),
        });

        if (!res.ok) {
          throw new Error("获取课程信息失败");
        }

        const data = await res.json();
        setCourse(data);
        setLessons(data.lessons || []);
        setAssignments(
          data.lessons?.flatMap((l: any) => l.assignments || []) || []
        );
        setFormData({
          title: data.title,
          description: data.description,
          instrument: data.instrument,
          difficulty: data.difficulty,
          thumbnailUrl: data.thumbnailUrl || "",
          price: data.price,
          isPublished: data.isPublished,
        });
        setLessonForm((prev) => ({
          ...prev,
          orderIndex: data.lessons?.length || 0,
        }));
      } catch (err: any) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    fetchCourse();
  }, [user, courseId]);

  const handleUpdateCourse = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setIsSubmitting(true);

    try {
      const res = await fetch(`/api/teacher/courses/${courseId}`, {
        method: "PUT",
        headers: getAuthHeaders(),
        body: JSON.stringify(formData),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || "更新课程失败");
      }

      setCourse(data);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleAddLesson = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    try {
      const res = await fetch("/api/teacher/lessons", {
        method: "POST",
        headers: getAuthHeaders(),
        body: JSON.stringify({
          ...lessonForm,
          courseId,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || "添加课时失败");
      }

      setLessons((prev) => [...prev, data]);
      setLessonForm({
        title: "",
        description: "",
        videoUrl: "",
        audioUrl: "",
        duration: 0,
        orderIndex: lessons.length + 1,
      });
      setShowLessonForm(false);
    } catch (err: any) {
      setError(err.message);
    }
  };

  const handleUpdateLesson = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingLesson) return;
    setError("");

    try {
      const res = await fetch(`/api/teacher/lessons/${editingLesson.id}`, {
        method: "PUT",
        headers: getAuthHeaders(),
        body: JSON.stringify(lessonForm),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || "更新课时失败");
      }

      setLessons((prev) =>
        prev.map((l) => (l.id === editingLesson.id ? data : l))
      );
      setEditingLesson(null);
      setShowLessonForm(false);
      setLessonForm({
        title: "",
        description: "",
        videoUrl: "",
        audioUrl: "",
        duration: 0,
        orderIndex: lessons.length,
      });
    } catch (err: any) {
      setError(err.message);
    }
  };

  const handleDeleteLesson = async (lessonId: number) => {
    if (!confirm("确定要删除这个课时吗？")) return;
    setError("");

    try {
      const res = await fetch(`/api/teacher/lessons/${lessonId}`, {
        method: "DELETE",
        headers: getAuthHeaders(),
      });

      if (!res.ok) {
        throw new Error("删除课时失败");
      }

      setLessons((prev) => prev.filter((l) => l.id !== lessonId));
    } catch (err: any) {
      setError(err.message);
    }
  };

  const handleReorderLesson = async (
    lessonId: number,
    direction: "up" | "down"
  ) => {
    const index = lessons.findIndex((l) => l.id === lessonId);
    if (index === -1) return;

    const newIndex = direction === "up" ? index - 1 : index + 1;
    if (newIndex < 0 || newIndex >= lessons.length) return;

    const newLessons = [...lessons];
    const [movedLesson] = newLessons.splice(index, 1);
    newLessons.splice(newIndex, 0, movedLesson);

    const updatedLessons = newLessons.map((l, i) => ({
      ...l,
      orderIndex: i,
    }));

    setLessons(updatedLessons);

    try {
      await fetch(`/api/teacher/lessons/${lessonId}`, {
        method: "PUT",
        headers: getAuthHeaders(),
        body: JSON.stringify({ orderIndex: newIndex }),
      });

      const otherLesson = updatedLessons.find(
        (l, i) => i === index && l.id !== lessonId
      );
      if (otherLesson) {
        await fetch(`/api/teacher/lessons/${otherLesson.id}`, {
          method: "PUT",
          headers: getAuthHeaders(),
          body: JSON.stringify({ orderIndex: index }),
        });
      }
    } catch (err: any) {
      setError(err.message);
    }
  };

  const handleCourseFormChange = (
    e: React.ChangeEvent<
      HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement
    >
  ) => {
    const { name, value, type } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]:
        type === "checkbox"
          ? (e.target as HTMLInputElement).checked
          : type === "number"
          ? parseFloat(value) || 0
          : value,
    }));
  };

  const handleLessonFormChange = (
    e: React.ChangeEvent<
      HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement
    >
  ) => {
    const { name, value, type } = e.target;
    setLessonForm((prev) => ({
      ...prev,
      [name]:
        type === "number" ? parseFloat(value) || 0 : value,
    }));
  };

  const startEditLesson = (lesson: Lesson) => {
    setEditingLesson(lesson);
    setLessonForm({
      title: lesson.title,
      description: lesson.description,
      videoUrl: lesson.videoUrl || "",
      audioUrl: lesson.audioUrl || "",
      duration: lesson.duration,
      orderIndex: lesson.orderIndex,
    });
    setShowLessonForm(true);
    setActiveTab("lessons");
  };

  if (isLoading || loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600"></div>
      </div>
    );
  }

  if (!course) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <p className="text-gray-600 mb-4">课程不存在</p>
          <button
            onClick={() => router.push("/teacher/courses")}
            className="px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700"
          >
            返回课程列表
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-8">
          <button
            onClick={() => router.back()}
            className="flex items-center text-gray-600 hover:text-gray-900 mb-4 transition-colors"
          >
            <ArrowLeft className="w-4 h-4 mr-2" />
            返回
          </button>
          <h1 className="text-3xl font-bold text-gray-900 flex items-center">
            <BookOpen className="mr-3 h-8 w-8 text-indigo-600" />
            编辑课程：{course.title}
          </h1>
        </div>

        {error && (
          <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg text-red-700">
            {error}
          </div>
        )}

        <div className="bg-white rounded-xl shadow-sm border border-gray-100 mb-6">
          <div className="border-b border-gray-100">
            <nav className="flex space-x-8 px-6">
              {[
                { id: "info", label: "课程信息", icon: BookOpen },
                { id: "lessons", label: "课时管理", icon: Video },
                { id: "assignments", label: "作业管理", icon: FileText },
              ].map((tab) => {
                const Icon = tab.icon;
                return (
                  <button
                    key={tab.id}
                    onClick={() =>
                      setActiveTab(tab.id as "info" | "lessons" | "assignments")
                    }
                    className={`flex items-center py-4 px-1 border-b-2 font-medium text-sm transition-colors ${
                      activeTab === tab.id
                        ? "border-indigo-500 text-indigo-600"
                        : "border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300"
                    }`}
                  >
                    <Icon className="w-4 h-4 mr-2" />
                    {tab.label}
                  </button>
                );
              })}
            </nav>
          </div>

          <div className="p-6">
            {activeTab === "info" && (
              <form
                onSubmit={handleUpdateCourse}
                className="space-y-6"
              >
                <div className="space-y-4">
                  <div>
                    <label
                      htmlFor="title"
                      className="block text-sm font-medium text-gray-700 mb-1"
                    >
                      课程标题 <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      id="title"
                      name="title"
                      value={formData.title}
                      onChange={handleCourseFormChange}
                      required
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-colors"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="description"
                      className="block text-sm font-medium text-gray-700 mb-1"
                    >
                      课程描述 <span className="text-red-500">*</span>
                    </label>
                    <textarea
                      id="description"
                      name="description"
                      value={formData.description}
                      onChange={handleCourseFormChange}
                      required
                      rows={4}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-colors resize-none"
                    />
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label
                        htmlFor="instrument"
                        className="block text-sm font-medium text-gray-700 mb-1"
                      >
                        乐器 <span className="text-red-500">*</span>
                      </label>
                      <select
                        id="instrument"
                        name="instrument"
                        value={formData.instrument}
                        onChange={handleCourseFormChange}
                        required
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-colors"
                      >
                        {Object.entries(INSTRUMENT_LABELS).map(
                          ([key, label]) => (
                            <option key={key} value={key}>
                              {label}
                            </option>
                          )
                        )}
                      </select>
                    </div>

                    <div>
                      <label
                        htmlFor="difficulty"
                        className="block text-sm font-medium text-gray-700 mb-1"
                      >
                        难度级别 <span className="text-red-500">*</span>
                      </label>
                      <select
                        id="difficulty"
                        name="difficulty"
                        value={formData.difficulty}
                        onChange={handleCourseFormChange}
                        required
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-colors"
                      >
                        {Object.entries(DIFFICULTY_LABELS).map(
                          ([key, label]) => (
                            <option key={key} value={key}>
                              {label}
                            </option>
                          )
                        )}
                      </select>
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="price"
                      className="block text-sm font-medium text-gray-700 mb-1"
                    >
                      价格 (元)
                    </label>
                    <input
                      type="number"
                      id="price"
                      name="price"
                      value={formData.price}
                      onChange={handleCourseFormChange}
                      min="0"
                      step="0.01"
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-colors"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      课程封面
                    </label>
                    {formData.thumbnailUrl ? (
                      <div className="relative inline-block">
                        <img
                          src={formData.thumbnailUrl}
                          alt="课程封面"
                          className="w-full h-48 object-cover rounded-lg"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            setFormData((prev) => ({
                              ...prev,
                              thumbnailUrl: "",
                            }))
                          }
                          className="absolute top-2 right-2 p-2 bg-red-500 text-white rounded-full hover:bg-red-600 transition-colors"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                    ) : (
                      <FileUpload
                        accept="image/*"
                        onUpload={(url) =>
                          setFormData((prev) => ({
                            ...prev,
                            thumbnailUrl: url,
                          }))
                        }
                        maxSize={5 * 1024 * 1024}
                      />
                    )}
                  </div>

                  <div className="flex items-center">
                    <input
                      type="checkbox"
                      id="isPublished"
                      name="isPublished"
                      checked={formData.isPublished}
                      onChange={handleCourseFormChange}
                      className="h-4 w-4 text-indigo-600 focus:ring-indigo-500 border-gray-300 rounded"
                    />
                    <label
                      htmlFor="isPublished"
                      className="ml-2 block text-sm text-gray-700"
                    >
                      发布课程
                    </label>
                  </div>
                </div>

                <div className="flex justify-end">
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="inline-flex items-center px-6 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed shadow-md hover:shadow-lg"
                  >
                    <Save className="mr-2 h-4 w-4" />
                    {isSubmitting ? "保存中..." : "保存更改"}
                  </button>
                </div>
              </form>
            )}

            {activeTab === "lessons" && (
              <div className="space-y-6">
                <div className="flex justify-between items-center">
                  <h3 className="text-lg font-semibold text-gray-900">
                    课时列表 ({lessons.length})
                  </h3>
                  {!showLessonForm && (
                    <button
                      type="button"
                      onClick={() => {
                        setShowLessonForm(true);
                        setEditingLesson(null);
                        setLessonForm({
                          title: "",
                          description: "",
                          videoUrl: "",
                          audioUrl: "",
                          duration: 0,
                          orderIndex: lessons.length,
                        });
                      }}
                      className="inline-flex items-center px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors"
                    >
                      <Plus className="mr-2 h-4 w-4" />
                      添加课时
                    </button>
                  )}
                </div>

                {showLessonForm && (
                  <div className="bg-gray-50 rounded-lg p-6">
                    <div className="flex justify-between items-center mb-4">
                      <h4 className="font-medium text-gray-900">
                        {editingLesson ? "编辑课时" : "添加新课时"}
                      </h4>
                      <button
                        type="button"
                        onClick={() => {
                          setShowLessonForm(false);
                          setEditingLesson(null);
                        }}
                        className="text-gray-400 hover:text-gray-600"
                      >
                        <X className="w-5 h-5" />
                      </button>
                    </div>

                    <form
                      onSubmit={
                        editingLesson
                          ? handleUpdateLesson
                          : handleAddLesson
                      }
                      className="space-y-4"
                    >
                      <div>
                        <label
                          htmlFor="lesson-title"
                          className="block text-sm font-medium text-gray-700 mb-1"
                        >
                          课时标题 <span className="text-red-500">*</span>
                        </label>
                        <input
                          type="text"
                          id="lesson-title"
                          name="title"
                          value={lessonForm.title}
                          onChange={handleLessonFormChange}
                          required
                          className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-colors"
                          placeholder="输入课时标题"
                        />
                      </div>

                      <div>
                        <label
                          htmlFor="lesson-description"
                          className="block text-sm font-medium text-gray-700 mb-1"
                        >
                          课时描述 <span className="text-red-500">*</span>
                        </label>
                        <textarea
                          id="lesson-description"
                          name="description"
                          value={lessonForm.description}
                          onChange={handleLessonFormChange}
                          required
                          rows={3}
                          className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-colors resize-none"
                          placeholder="描述课时内容"
                        />
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                          <label
                            htmlFor="lesson-duration"
                            className="block text-sm font-medium text-gray-700 mb-1"
                          >
                            时长 (分钟)
                          </label>
                          <input
                            type="number"
                            id="lesson-duration"
                            name="duration"
                            value={lessonForm.duration}
                            onChange={handleLessonFormChange}
                            min="0"
                            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-colors"
                          />
                        </div>
                        <div>
                          <label
                            htmlFor="lesson-order"
                            className="block text-sm font-medium text-gray-700 mb-1"
                          >
                            排序
                          </label>
                          <input
                            type="number"
                            id="lesson-order"
                            name="orderIndex"
                            value={lessonForm.orderIndex}
                            onChange={handleLessonFormChange}
                            min="0"
                            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-colors"
                          />
                        </div>
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                          视频文件
                        </label>
                        {lessonForm.videoUrl ? (
                          <div className="flex items-center justify-between p-3 bg-gray-100 rounded-lg">
                            <div className="flex items-center">
                              <Video className="w-5 h-5 text-indigo-600 mr-2" />
                              <span className="text-sm text-gray-700">
                                视频已上传
                              </span>
                            </div>
                            <button
                              type="button"
                              onClick={() =>
                                setLessonForm((prev) => ({
                                  ...prev,
                                  videoUrl: "",
                                }))
                              }
                              className="text-red-600 hover:text-red-700 text-sm"
                            >
                              移除
                            </button>
                          </div>
                        ) : (
                          <FileUpload
                            accept="video/*"
                            onUpload={(url) =>
                              setLessonForm((prev) => ({
                                ...prev,
                                videoUrl: url,
                              }))
                            }
                          />
                        )}
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                          音频文件
                        </label>
                        {lessonForm.audioUrl ? (
                          <div className="flex items-center justify-between p-3 bg-gray-100 rounded-lg">
                            <div className="flex items-center">
                              <Music className="w-5 h-5 text-indigo-600 mr-2" />
                              <span className="text-sm text-gray-700">
                                音频已上传
                              </span>
                            </div>
                            <button
                              type="button"
                              onClick={() =>
                                setLessonForm((prev) => ({
                                  ...prev,
                                  audioUrl: "",
                                }))
                              }
                              className="text-red-600 hover:text-red-700 text-sm"
                            >
                              移除
                            </button>
                          </div>
                        ) : (
                          <FileUpload
                            accept="audio/*"
                            onUpload={(url) =>
                              setLessonForm((prev) => ({
                                ...prev,
                                audioUrl: url,
                              }))
                            }
                          />
                        )}
                      </div>

                      <div className="flex justify-end space-x-3">
                        <button
                          type="button"
                          onClick={() => {
                            setShowLessonForm(false);
                            setEditingLesson(null);
                          }}
                          className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors"
                        >
                          取消
                        </button>
                        <button
                          type="submit"
                          className="inline-flex items-center px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors"
                        >
                          <Save className="mr-2 h-4 w-4" />
                          {editingLesson ? "更新课时" : "添加课时"}
                        </button>
                      </div>
                    </form>
                  </div>
                )}

                {lessons.length === 0 ? (
                  <div className="text-center py-12">
                    <Video className="mx-auto h-12 w-12 text-gray-300" />
                    <h4 className="mt-4 text-lg font-medium text-gray-900">
                      还没有课时
                    </h4>
                    <p className="mt-2 text-gray-500">
                      添加第一个课时开始构建课程内容
                    </p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {lessons.map((lesson, index) => (
                      <div
                        key={lesson.id}
                        className="flex items-center justify-between p-4 bg-white border border-gray-200 rounded-lg hover:shadow-sm transition-shadow"
                      >
                        <div className="flex items-center space-x-4">
                          <div className="flex flex-col space-y-1">
                            <button
                              type="button"
                              onClick={() =>
                                handleReorderLesson(lesson.id, "up")
                              }
                              disabled={index === 0}
                              className="p-1 text-gray-400 hover:text-indigo-600 disabled:opacity-30 disabled:cursor-not-allowed"
                            >
                              <ChevronUp className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                handleReorderLesson(lesson.id, "down")
                              }
                              disabled={index === lessons.length - 1}
                              className="p-1 text-gray-400 hover:text-indigo-600 disabled:opacity-30 disabled:cursor-not-allowed"
                            >
                              <ChevronDown className="w-4 h-4" />
                            </button>
                          </div>
                          <div className="w-8 h-8 bg-indigo-100 text-indigo-600 rounded-full flex items-center justify-center font-semibold text-sm">
                            {index + 1}
                          </div>
                          <div>
                            <h4 className="font-medium text-gray-900">
                              {lesson.title}
                            </h4>
                            <p className="text-sm text-gray-500">
                              {lesson.duration} 分钟
                              {lesson.videoUrl && (
                                <span className="ml-2 inline-flex items-center">
                                  <Video className="w-3 h-3 mr-1" />
                                  视频
                                </span>
                              )}
                              {lesson.audioUrl && (
                                <span className="ml-2 inline-flex items-center">
                                  <Music className="w-3 h-3 mr-1" />
                                  音频
                                </span>
                              )}
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center space-x-2">
                          <button
                            type="button"
                            onClick={() => startEditLesson(lesson)}
                            className="p-2 text-gray-400 hover:text-indigo-600 hover:bg-gray-100 rounded-lg transition-colors"
                            title="编辑"
                          >
                            <Edit2 className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteLesson(lesson.id)}
                            className="p-2 text-gray-400 hover:text-red-600 hover:bg-gray-100 rounded-lg transition-colors"
                            title="删除"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {activeTab === "assignments" && (
              <div className="space-y-6">
                <h3 className="text-lg font-semibold text-gray-900">
                  作业管理 ({assignments.length})
                </h3>

                {assignments.length === 0 ? (
                  <div className="text-center py-12">
                    <FileText className="mx-auto h-12 w-12 text-gray-300" />
                    <h4 className="mt-4 text-lg font-medium text-gray-900">
                      还没有作业
                    </h4>
                    <p className="mt-2 text-gray-500">
                      可以在每个课时中创建作业
                    </p>
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full">
                      <thead className="bg-gray-50">
                        <tr>
                          <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                            作业标题
                          </th>
                          <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                            所属课时
                          </th>
                          <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                            提交数
                          </th>
                          <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                            截止日期
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-100">
                        {assignments.map((assignment: any) => (
                          <tr
                            key={assignment.id}
                            className="hover:bg-gray-50"
                          >
                            <td className="px-4 py-3">
                              <div className="font-medium text-gray-900">
                                {assignment.title}
                              </div>
                              <div className="text-sm text-gray-500">
                                {assignment.description}
                              </div>
                            </td>
                            <td className="px-4 py-3 text-sm text-gray-500">
                              {lessons.find(
                                (l) => l.id === assignment.lessonId
                              )?.title || "未知课时"}
                            </td>
                            <td className="px-4 py-3 text-sm text-gray-500">
                              {assignment._count?.submissions || 0}
                            </td>
                            <td className="px-4 py-3 text-sm text-gray-500">
                              {assignment.dueDate
                                ? new Date(
                                    assignment.dueDate
                                  ).toLocaleDateString("zh-CN")
                                : "无"}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
