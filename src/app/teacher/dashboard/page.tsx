"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  LayoutDashboard,
  BookOpen,
  Users,
  Video,
  FileText,
  Plus,
  Edit2,
  Trash2,
  BookMarked,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { Course, TeacherDashboardStats } from "@/lib/types";
import { INSTRUMENT_LABELS, DIFFICULTY_LABELS } from "@/lib/constants";

function getAuthHeaders(): HeadersInit {
  const token = localStorage.getItem("token");
  return {
    "Content-Type": "application/json",
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
}

export default function TeacherDashboard() {
  const { user, isLoading } = useAuth();
  const router = useRouter();
  const [stats, setStats] = useState<TeacherDashboardStats | null>(null);
  const [courses, setCourses] = useState<Course[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!isLoading && !user) {
      router.push("/login");
    }
  }, [user, isLoading, router]);

  useEffect(() => {
    if (!user) {
      return;
    }

    const fetchData = async () => {
      try {
        const [coursesRes, statsRes] = await Promise.all([
          fetch("/api/teacher/courses", {
          headers: getAuthHeaders(),
        }),
          fetch("/api/teacher/courses", {
          headers: getAuthHeaders(),
        }),
        ]);

        if (!coursesRes.ok || !statsRes.ok) {
          throw new Error("获取数据失败");
        }

        const coursesData = await coursesRes.json();
        setCourses(coursesData);

        const statsData = await statsRes.json();
        const totalStudents = statsData.reduce(
          (sum: number, c: any) => sum + (c._count?.enrollments || 0),
          0
        );
        const totalLessons = statsData.reduce(
          (sum: number, c: any) => sum + (c._count?.lessons || 0),
          0
        );

        setStats({
          totalCourses: statsData.length,
          totalStudents,
          totalLessons,
          pendingAssignments: 0,
        });
      } catch (err: any) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [user]);

  if (isLoading || loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600"></div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <p className="text-red-600 text-lg mb-4">{error}</p>
          <button
            onClick={() => router.refresh()}
            className="px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700"
          >
            重试
          </button>
        </div>
      </div>
    );
  }

  const statCards = [
    {
      title: "课程总数",
      value: stats?.totalCourses || 0,
      icon: BookOpen,
      color: "from-blue-500 to-blue-600",
      bgColor: "bg-blue-50",
      textColor: "text-blue-600",
    },
    {
      title: "学生总数",
      value: stats?.totalStudents || 0,
      icon: Users,
      color: "from-green-500 to-green-600",
      bgColor: "bg-green-50",
      textColor: "text-green-600",
    },
    {
      title: "课时总数",
      value: stats?.totalLessons || 0,
      icon: Video,
      color: "from-purple-500 to-purple-600",
      bgColor: "bg-purple-50",
      textColor: "text-purple-600",
    },
    {
      title: "待处理作业",
      value: stats?.pendingAssignments || 0,
      icon: FileText,
      color: "from-orange-500 to-orange-600",
      bgColor: "bg-orange-50",
      textColor: "text-orange-600",
    },
  ];

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-8">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold text-gray-900 flex items-center">
                <LayoutDashboard className="mr-3 h-8 w-8 text-indigo-600" />
                教师仪表板
              </h1>
              <p className="mt-2 text-gray-600">
                欢迎回来，{user?.name}！管理您的课程和学生。
              </p>
            </div>
            <button
              onClick={() => router.push("/teacher/courses/create")}
              className="inline-flex items-center px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors shadow-md hover:shadow-lg"
            >
              <Plus className="mr-2 h-4 w-4" />
              创建新课程
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          {statCards.map((stat, index) => {
            const Icon = stat.icon;
            return (
              <div
                key={index}
                className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden"
              >
                <div className="p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-gray-500">
                        {stat.title}
                      </p>
                      <p className="text-3xl font-bold text-gray-900 mt-1">
                        {stat.value}
                      </p>
                    </div>
                    <div className={`p-3 rounded-xl ${stat.bgColor}`}>
                      <Icon className={`h-6 w-6 ${stat.textColor}`} />
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        <div className="bg-white rounded-xl shadow-sm border border-gray-100">
          <div className="px-6 py-4 border-b border-gray-100">
            <h2 className="text-lg font-semibold text-gray-900 flex items-center">
              <BookMarked className="mr-2 h-5 w-5 text-indigo-600" />
              我的课程
            </h2>
          </div>

          {courses.length === 0 ? (
            <div className="p-12 text-center">
              <BookOpen className="mx-auto h-12 w-12 text-gray-300" />
              <h3 className="mt-4 text-lg font-medium text-gray-900">
                还没有课程
              </h3>
              <p className="mt-2 text-gray-500">
                创建您的第一个课程开始教学
              </p>
              <button
                onClick={() => router.push("/teacher/courses/create")}
                className="mt-4 inline-flex items-center px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700"
              >
                <Plus className="mr-2 h-4 w-4" />
                创建课程
              </button>
            </div>
          ) : (
            <div className="divide-y divide-gray-100">
              {courses.map((course: any) => (
                <div
                  key={course.id}
                  className="px-6 py-4 hover:bg-gray-50 transition-colors"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-4">
                      {course.thumbnailUrl ? (
                        <img
                          src={course.thumbnailUrl}
                          alt={course.title}
                          className="w-16 h-16 rounded-lg object-cover"
                        />
                      ) : (
                        <div className="w-16 h-16 rounded-lg bg-gray-100 flex items-center justify-center">
                          <BookOpen className="w-8 h-8 text-gray-400" />
                        </div>
                      )}
                      <div>
                        <h3 className="font-medium text-gray-900">
                          {course.title}
                        </h3>
                        <p className="text-sm text-gray-500">
                          {INSTRUMENT_LABELS[course.instrument]} ·{" "}
                          {DIFFICULTY_LABELS[course.difficulty]} ·{" "}
                          {course._count?.lessons || 0} 课时 ·{" "}
                          {course._count?.enrollments || 0} 学生
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center space-x-2">
                      <span
                        className={`px-2 py-1 text-xs font-medium rounded-full ${
                          course.isPublished
                            ? "bg-green-100 text-green-800"
                            : "bg-gray-100 text-gray-800"
                        }`}
                      >
                        {course.isPublished ? "已发布" : "草稿"}
                      </span>
                      <button
                        onClick={() =>
                          router.push(`/teacher/courses/${course.id}/edit`)
                        }
                        className="p-2 text-gray-400 hover:text-indigo-600 hover:bg-gray-100 rounded-lg transition-colors"
                      >
                        <Edit2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
