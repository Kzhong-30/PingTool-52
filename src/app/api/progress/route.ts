import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import prisma from "@/lib/prisma";
import { verifyToken } from "@/lib/auth";

export const dynamic = 'force-dynamic';

export async function POST(request: NextRequest) {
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

    const body = await request.json();
    const { lessonId, watchedSeconds, completed } = body;

    if (!lessonId) {
      return NextResponse.json(
        { error: "Lesson ID is required" },
        { status: 400 }
      );
    }

    const lesson = await prisma.lesson.findUnique({
      where: { id: lessonId },
      include: {
        course: {
          include: {
            enrollments: {
              where: {
                studentId: decoded.id,
              },
            },
          },
        },
      },
    });

    if (!lesson) {
      return NextResponse.json(
        { error: "Lesson not found" },
        { status: 404 }
      );
    }

    if (!lesson.course.enrollments.length) {
      return NextResponse.json(
        { error: "You must enroll in the course first" },
        { status: 403 }
      );
    }

    const updateData: any = {
      lastWatchedAt: new Date(),
    };

    if (watchedSeconds !== undefined) {
      updateData.watchedSeconds = watchedSeconds;
    }

    if (completed !== undefined) {
      updateData.completed = completed;
    }

    const progress = await prisma.lessonProgress.upsert({
      where: {
        studentId_lessonId: {
          studentId: decoded.id,
          lessonId: lessonId,
        },
      },
      update: updateData,
      create: {
        studentId: decoded.id,
        lessonId: lessonId,
        watchedSeconds: watchedSeconds || 0,
        completed: completed || false,
        lastWatchedAt: new Date(),
      },
    });

    if (completed) {
      const courseLessons = await prisma.lesson.findMany({
        where: { courseId: lesson.courseId },
        select: { id: true },
      });

      const completedProgress = await prisma.lessonProgress.findMany({
        where: {
          studentId: decoded.id,
          lessonId: {
            in: courseLessons.map((l) => l.id),
          },
          completed: true,
        },
      });

      if (completedProgress.length === courseLessons.length) {
        await prisma.enrollment.update({
          where: {
            studentId_courseId: {
              studentId: decoded.id,
              courseId: lesson.courseId,
            },
          },
          data: {
            completed: true,
            completedAt: new Date(),
          },
        });
      }
    }

    return NextResponse.json(progress, { status: 200 });
  } catch (error) {
    console.error("Update progress error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
