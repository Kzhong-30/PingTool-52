import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { getAuthenticatedUser } from "@/lib/auth";
import { UserRole, UpdateCourseRequest } from "@/lib/types";

export const dynamic = 'force-dynamic';

export async function GET(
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
    const courseId = parseInt(params.id);

    if (isNaN(courseId)) {
      return NextResponse.json(
        { error: "Invalid course ID" },
        { status: 400 }
      );
    }

    const course = await prisma.course.findUnique({
      where: {
        id: courseId,
        teacherId: user.id,
      },
      include: {
        lessons: {
          orderBy: { orderIndex: "asc" },
          include: {
            assignments: {
              include: {
                _count: {
                  select: { submissions: true },
                },
              },
            },
          },
        },
        enrollments: {
          include: {
            student: {
              select: { id: true, name: true, email: true, avatarUrl: true },
            },
          },
        },
        _count: {
          select: { lessons: true, enrollments: true },
        },
      },
    });

    if (!course) {
      return NextResponse.json(
        { error: "Course not found" },
        { status: 404 }
      );
    }

    return NextResponse.json(course, { status: 200 });
  } catch (error) {
    console.error("Get course detail error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}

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
    const courseId = parseInt(params.id);

    if (isNaN(courseId)) {
      return NextResponse.json(
        { error: "Invalid course ID" },
        { status: 400 }
      );
    }

    const existingCourse = await prisma.course.findUnique({
      where: {
        id: courseId,
        teacherId: user.id,
      },
    });

    if (!existingCourse) {
      return NextResponse.json(
        { error: "Course not found" },
        { status: 404 }
      );
    }

    const body = (await request.json()) as UpdateCourseRequest;

    const {
      title,
      description,
      instrument,
      difficulty,
      thumbnailUrl,
      price,
      isPublished,
    } = body;

    const updatedCourse = await prisma.course.update({
      where: { id: courseId },
      data: {
        title: title ?? existingCourse.title,
        description: description ?? existingCourse.description,
        instrument: instrument ?? existingCourse.instrument,
        difficulty: difficulty ?? existingCourse.difficulty,
        thumbnailUrl: thumbnailUrl ?? existingCourse.thumbnailUrl,
        price: price ?? existingCourse.price,
        isPublished: isPublished ?? existingCourse.isPublished,
      },
    });

    return NextResponse.json(updatedCourse, { status: 200 });
  } catch (error) {
    console.error("Update course error:", error);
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
    const courseId = parseInt(params.id);

    if (isNaN(courseId)) {
      return NextResponse.json(
        { error: "Invalid course ID" },
        { status: 400 }
      );
    }

    const existingCourse = await prisma.course.findUnique({
      where: {
        id: courseId,
        teacherId: user.id,
      },
    });

    if (!existingCourse) {
      return NextResponse.json(
        { error: "Course not found" },
        { status: 404 }
      );
    }

    await prisma.$transaction([
      prisma.assignment.deleteMany({ where: { courseId } }),
      prisma.lessonProgress.deleteMany({
        where: { lesson: { courseId } },
      }),
      prisma.lesson.deleteMany({ where: { courseId } }),
      prisma.enrollment.deleteMany({ where: { courseId } }),
      prisma.course.delete({ where: { id: courseId } }),
    ]);

    return NextResponse.json(
      { message: "Course deleted successfully" },
      { status: 200 }
    );
  } catch (error) {
    console.error("Delete course error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
