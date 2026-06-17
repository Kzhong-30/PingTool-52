import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import prisma from "@/lib/prisma";
import { verifyToken } from "@/lib/auth";

export const dynamic = 'force-dynamic';

export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const courseId = parseInt(params.id);
    const authHeader = request.headers.get("authorization");
    const cookieToken = cookies().get("token")?.value;

    let token: string | null = null;
    let userId: number | null = null;

    if (authHeader && authHeader.startsWith("Bearer ")) {
      token = authHeader.substring(7);
    } else if (cookieToken) {
      token = cookieToken;
    }

    if (token) {
      const decoded = verifyToken(token);
      if (decoded) {
        userId = decoded.id;
      }
    }

    const course = await prisma.course.findUnique({
      where: { id: courseId },
      include: {
        teacher: {
          select: {
            id: true,
            name: true,
            avatarUrl: true,
            bio: true,
          },
        },
        lessons: {
          orderBy: {
            orderIndex: "asc",
          },
          include: {
            sheetMusic: {
              select: {
                id: true,
                title: true,
                pdfUrl: true,
              },
            },
            assignments: {
              select: {
                id: true,
                title: true,
                dueDate: true,
              },
            },
          },
        },
      },
    });

    if (!course) {
      return NextResponse.json(
        { error: "Course not found" },
        { status: 404 }
      );
    }

    if (!course.isPublished) {
      return NextResponse.json(
        { error: "Course not available" },
        { status: 403 }
      );
    }

    let enrollment = null;
    let progress = null;

    if (userId) {
      enrollment = await prisma.enrollment.findUnique({
        where: {
          studentId_courseId: {
            studentId: userId,
            courseId: courseId,
          },
        },
      });

      if (enrollment) {
        const lessonProgress = await prisma.lessonProgress.findMany({
          where: {
            studentId: userId,
            lessonId: {
              in: course.lessons.map((l) => l.id),
            },
          },
        });

        const completedLessons = lessonProgress.filter((p) => p.completed).length;
        const totalLessons = course.lessons.length;
        const progressPercent = totalLessons > 0
          ? Math.round((completedLessons / totalLessons) * 100)
          : 0;

        const totalWatchedSeconds = lessonProgress.reduce(
          (sum, p) => sum + p.watchedSeconds,
          0
        );

        progress = {
          enrollment,
          lessonProgress,
          completedLessons,
          totalLessons,
          progressPercent,
          totalWatchedSeconds,
        };
      }
    }

    return NextResponse.json(
      {
        ...course,
        enrollment,
        progress,
      },
      { status: 200 }
    );
  } catch (error) {
    console.error("Get course detail error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
