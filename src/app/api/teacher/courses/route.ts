import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { getAuthenticatedUser } from "@/lib/auth";
import { UserRole, CreateCourseRequest } from "@/lib/types";

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  try {
    const authResult = await getAuthenticatedUser(request, UserRole.TEACHER);

    if ("error" in authResult) {
      return NextResponse.json(
        { error: authResult.error },
        { status: authResult.status }
      );
    }

    const { user } = authResult;

    const courses = await prisma.course.findMany({
      where: { teacherId: user.id },
      include: {
        lessons: true,
        _count: {
          select: { enrollments: true, lessons: true },
        },
      },
      orderBy: { createdAt: "desc" },
    });

    return NextResponse.json(courses, { status: 200 });
  } catch (error) {
    console.error("Get teacher courses error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}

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

    const body = (await request.json()) as CreateCourseRequest;

    const {
      title,
      description,
      instrument,
      difficulty,
      thumbnailUrl,
      price,
      isPublished,
    } = body;

    if (!title || !description || !instrument || !difficulty) {
      return NextResponse.json(
        { error: "Missing required fields" },
        { status: 400 }
      );
    }

    const course = await prisma.course.create({
      data: {
        title,
        description,
        instrument,
        difficulty,
        thumbnailUrl,
        price: price || 0,
        isPublished: isPublished || false,
        teacherId: user.id,
      },
    });

    return NextResponse.json(course, { status: 201 });
  } catch (error) {
    console.error("Create course error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
