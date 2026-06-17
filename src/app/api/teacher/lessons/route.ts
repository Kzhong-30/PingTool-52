import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { getAuthenticatedUser } from "@/lib/auth";
import { UserRole, CreateLessonRequest } from "@/lib/types";

export const dynamic = 'force-dynamic';

export async function POST(request: NextRequest) {
  try {
    const authResult = await getAuthenticatedUser(request, UserRole.TEACHER);

    if ("error" in authResult) {
      return NextResponse.json(
        { error: authResult.error },
        { status: authResult.status }
      );
    }

    const { user } = authResult;

    const body = (await request.json()) as CreateLessonRequest;

    const {
      title,
      description,
      videoUrl,
      audioUrl,
      duration,
      orderIndex,
      courseId,
    } = body;

    if (!title || !description || courseId === undefined) {
      return NextResponse.json(
        { error: "Missing required fields" },
        { status: 400 }
      );
    }

    const course = await prisma.course.findUnique({
      where: {
        id: courseId,
        teacherId: user.id,
      },
    });

    if (!course) {
      return NextResponse.json(
        { error: "Course not found or you don't have permission" },
        { status: 404 }
      );
    }

    const lesson = await prisma.lesson.create({
      data: {
        title,
        description,
        videoUrl,
        audioUrl,
        duration: duration || 0,
        orderIndex: orderIndex ?? 0,
        courseId,
      },
    });

    return NextResponse.json(lesson, { status: 201 });
  } catch (error) {
    console.error("Create lesson error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
