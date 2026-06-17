import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import prisma from "@/lib/prisma";
import { verifyToken } from "@/lib/auth";

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  try {
    const authHeader = request.headers.get("authorization");
    const cookieToken = cookies().get("token")?.value;

    let token: string | null = null;

    if (authHeader && authHeader.startsWith("Bearer ")) {
      token = authHeader.substring(7);
    } else if (cookieToken) {
      token = cookieToken;
    }

    if (!token) {
      return NextResponse.json(
        { error: "Not authenticated" },
        { status: 401 }
      );
    }

    const decoded = verifyToken(token);
    if (!decoded) {
      return NextResponse.json(
        { error: "Invalid or expired token" },
        { status: 401 }
      );
    }

    const enrollments = await prisma.enrollment.findMany({
      where: {
        studentId: decoded.id,
      },
      include: {
        course: {
          include: {
            teacher: {
              select: {
                id: true,
                name: true,
              },
            },
            lessons: {
              orderBy: {
                orderIndex: "asc",
              },
              select: {
                id: true,
                title: true,
                orderIndex: true,
              },
            },
          },
        },
      },
      orderBy: {
        enrolledAt: "desc",
      },
    });

    const enrollmentsWithProgress = await Promise.all(
      enrollments.map(async (enrollment) => {
        const lessonProgress = await prisma.lessonProgress.findMany({
          where: {
            studentId: decoded.id,
            lessonId: {
              in: enrollment.course.lessons.map((l) => l.id),
            },
          },
        });

        const completedLessons = lessonProgress.filter((p) => p.completed).length;
        const totalLessons = enrollment.course.lessons.length;
        const progressPercent = totalLessons > 0
          ? Math.round((completedLessons / totalLessons) * 100)
          : 0;

        const totalWatchedSeconds = lessonProgress.reduce(
          (sum, p) => sum + p.watchedSeconds,
          0
        );

        let lastWatchedLesson = null;
        if (lessonProgress.length > 0) {
          const sortedProgress = [...lessonProgress].sort(
            (a, b) =>
              new Date(b.lastWatchedAt).getTime() - new Date(a.lastWatchedAt).getTime()
          );
          const lastProgress = sortedProgress[0];
          lastWatchedLesson = enrollment.course.lessons.find(
            (l) => l.id === lastProgress.lessonId
          );
        }

        return {
          ...enrollment,
          progress: {
            lessonProgress,
            completedLessons,
            totalLessons,
            progressPercent,
            totalWatchedSeconds,
          },
          lastWatchedLesson,
        };
      })
    );

    return NextResponse.json(enrollmentsWithProgress, { status: 200 });
  } catch (error) {
    console.error("Get enrollments error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
