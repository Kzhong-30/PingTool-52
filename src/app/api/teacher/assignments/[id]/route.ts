import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import prisma from "@/lib/prisma";
import { verifyToken } from "@/lib/auth";

export const dynamic = 'force-dynamic';

export async function PUT(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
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

    const assignmentId = parseInt(params.id);

    const existingAssignment = await prisma.assignment.findUnique({
      where: { id: assignmentId },
      include: {
        course: true,
      },
    });

    if (!existingAssignment) {
      return NextResponse.json(
        { error: "作业不存在" },
        { status: 404 }
      );
    }

    if (existingAssignment.course.teacherId !== decoded.id) {
      return NextResponse.json(
        { error: "您无权修改此作业" },
        { status: 403 }
      );
    }

    const body = await request.json();
    const { title, description, dueDate, lessonId, courseId } = body;

    if (courseId) {
      const course = await prisma.course.findUnique({
        where: { id: parseInt(courseId) },
      });

      if (!course || course.teacherId !== decoded.id) {
        return NextResponse.json(
          { error: "课程不存在或您无权访问" },
          { status: 404 }
        );
      }
    }

    if (lessonId) {
      const lesson = await prisma.lesson.findUnique({
        where: { id: parseInt(lessonId) },
      });

      if (!lesson || lesson.courseId !== (courseId ? parseInt(courseId) : existingAssignment.courseId)) {
        return NextResponse.json(
          { error: "课时不存在或不属于该课程" },
          { status: 404 }
        );
      }
    }

    const updateData: any = {};
    if (title) updateData.title = title;
    if (description) updateData.description = description;
    if (dueDate !== undefined) updateData.dueDate = dueDate ? new Date(dueDate) : null;
    if (lessonId) updateData.lessonId = parseInt(lessonId);
    if (courseId) updateData.courseId = parseInt(courseId);

    const assignment = await prisma.assignment.update({
      where: { id: assignmentId },
      data: updateData,
    });

    return NextResponse.json(assignment, { status: 200 });
  } catch (error) {
    console.error("更新作业错误:", error);
    return NextResponse.json(
      { error: "服务器内部错误" },
      { status: 500 }
    );
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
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

    const assignmentId = parseInt(params.id);

    const existingAssignment = await prisma.assignment.findUnique({
      where: { id: assignmentId },
      include: {
        course: true,
      },
    });

    if (!existingAssignment) {
      return NextResponse.json(
        { error: "作业不存在" },
        { status: 404 }
      );
    }

    if (existingAssignment.course.teacherId !== decoded.id) {
      return NextResponse.json(
        { error: "您无权删除此作业" },
        { status: 403 }
      );
    }

    await prisma.submission.deleteMany({
      where: { assignmentId },
    });

    await prisma.assignment.delete({
      where: { id: assignmentId },
    });

    return NextResponse.json(
      { message: "作业删除成功" },
      { status: 200 }
    );
  } catch (error) {
    console.error("删除作业错误:", error);
    return NextResponse.json(
      { error: "服务器内部错误" },
      { status: 500 }
    );
  }
}
