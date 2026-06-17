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
        { error: "未授权访问" },
        { status: 401 }
      );
    }

    const decoded = verifyToken(token);

    if (!decoded || decoded.role !== "TEACHER") {
      return NextResponse.json(
        { error: "权限不足" },
        { status: 403 }
      );
    }

    const body = await request.json();
    const { title, description, dueDate, lessonId, courseId } = body;

    if (!title || !description || !lessonId || !courseId) {
      return NextResponse.json(
        { error: "请填写所有必填字段" },
        { status: 400 }
      );
    }

    const course = await prisma.course.findUnique({
      where: { id: parseInt(courseId) },
    });

    if (!course) {
      return NextResponse.json(
        { error: "课程不存在" },
        { status: 404 }
      );
    }

    if (course.teacherId !== decoded.id) {
      return NextResponse.json(
        { error: "您无权为此课程创建作业" },
        { status: 403 }
      );
    }

    const lesson = await prisma.lesson.findUnique({
      where: { id: parseInt(lessonId) },
    });

    if (!lesson || lesson.courseId !== parseInt(courseId)) {
      return NextResponse.json(
        { error: "课时不存在或不属于该课程" },
        { status: 404 }
      );
    }

    const assignment = await prisma.assignment.create({
      data: {
        title,
        description,
        dueDate: dueDate ? new Date(dueDate) : null,
        lessonId: parseInt(lessonId),
        courseId: parseInt(courseId),
      },
    });

    return NextResponse.json(assignment, { status: 201 });
  } catch (error) {
    console.error("创建作业错误:", error);
    return NextResponse.json(
      { error: "服务器内部错误" },
      { status: 500 }
    );
  }
}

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
        { error: "未授权访问" },
        { status: 401 }
      );
    }

    const decoded = verifyToken(token);

    if (!decoded || decoded.role !== "TEACHER") {
      return NextResponse.json(
        { error: "权限不足" },
        { status: 403 }
      );
    }

    const { searchParams } = new URL(request.url);
    const courseId = searchParams.get("courseId");

    const whereClause: any = {
      course: {
        teacherId: decoded.id,
      },
    };

    if (courseId) {
      whereClause.courseId = parseInt(courseId);
    }

    const assignments = await prisma.assignment.findMany({
      where: whereClause,
      include: {
        course: {
          select: {
            id: true,
            title: true,
          },
        },
        lesson: {
          select: {
            id: true,
            title: true,
          },
        },
        _count: {
          select: {
            submissions: true,
          },
        },
      },
      orderBy: {
        createdAt: "desc",
      },
    });

    return NextResponse.json(assignments, { status: 200 });
  } catch (error) {
    console.error("获取作业列表错误:", error);
    return NextResponse.json(
      { error: "服务器内部错误" },
      { status: 500 }
    );
  }
}
