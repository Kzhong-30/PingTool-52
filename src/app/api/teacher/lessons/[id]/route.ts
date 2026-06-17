import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { getAuthenticatedUser } from "@/lib/auth";
import { UserRole, UpdateLessonRequest } from "@/lib/types";

export const dynamic = 'force-dynamic';

export async function PUT(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const authResult = await getAuthenticatedUser(request, UserRole.TEACHER);

    if ("error" in authResult) {
      return NextResponse.json(
        { error: authResult.error },
        { status: authResult.status }
      );
    }

    const { user } = authResult;
    const lessonId = parseInt(params.id);

    if (isNaN(lessonId)) {
      return NextResponse.json(
        { error: "Invalid lesson ID" },
        { status: 400 }
      );
    }

    const existingLesson = await prisma.lesson.findUnique({
      where: { id: lessonId },
      include: { course: true },
    });

    if (!existingLesson) {
      return NextResponse.json(
        { error: "Lesson not found" },
        { status: 404 }
      );
    }

    if (existingLesson.course.teacherId !== user.id) {
      return NextResponse.json(
        { error: "Forbidden: insufficient permissions" },
        { status: 403 }
      );
    }

    const body = (await request.json()) as UpdateLessonRequest;

    const {
      title,
      description,
      videoUrl,
      audioUrl,
      duration,
      orderIndex,
    } = body;

    const updatedLesson = await prisma.lesson.update({
      where: { id: lessonId },
      data: {
        title: title ?? existingLesson.title,
        description: description ?? existingLesson.description,
        videoUrl: videoUrl ?? existingLesson.videoUrl,
        audioUrl: audioUrl ?? existingLesson.audioUrl,
        duration: duration ?? existingLesson.duration,
        orderIndex: orderIndex ?? existingLesson.orderIndex,
      },
    });

    return NextResponse.json(updatedLesson, { status: 200 });
  } catch (error) {
    console.error("Update lesson error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const authResult = await getAuthenticatedUser(request, UserRole.TEACHER);

    if ("error" in authResult) {
      return NextResponse.json(
        { error: authResult.error },
        { status: authResult.status }
      );
    }

    const { user } = authResult;
    const lessonId = parseInt(params.id);

    if (isNaN(lessonId)) {
      return NextResponse.json(
        { error: "Invalid lesson ID" },
        { status: 400 }
      );
    }

    const existingLesson = await prisma.lesson.findUnique({
      where: { id: lessonId },
      include: { course: true },
    });

    if (!existingLesson) {
      return NextResponse.json(
        { error: "Lesson not found" },
        { status: 404 }
      );
    }

    if (existingLesson.course.teacherId !== user.id) {
      return NextResponse.json(
        { error: "Forbidden: insufficient permissions" },
        { status: 403 }
      );
    }

    await prisma.$transaction([
      prisma.assignment.deleteMany({ where: { lessonId } }),
      prisma.lessonProgress.deleteMany({ where: { lessonId } }),
      prisma.lesson.delete({ where: { id: lessonId } }),
    ]);

    return NextResponse.json(
      { message: "Lesson deleted successfully" },
      { status: 200 }
    );
  } catch (error) {
    console.error("Delete lesson error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
