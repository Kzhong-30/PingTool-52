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

    if (!decoded) {
      return NextResponse.json(
        { error: "无效的令牌" },
        { status: 401 }
      );
    }

    const assignmentId = parseInt(params.id);

    const assignment = await prisma.assignment.findUnique({
      where: { id: assignmentId },
      include: {
        course: {
          select: {
            id: true,
            title: true,
            teacher: {
              select: {
                id: true,
                name: true,
              },
            },
          },
        },
        lesson: {
          select: {
            id: true,
            title: true,
          },
        },
      },
    });

    if (!assignment) {
      return NextResponse.json(
        { error: "作业不存在" },
        { status: 404 }
      );
    }

    if (decoded.role === "STUDENT") {
      const enrollment = await prisma.enrollment.findUnique({
        where: {
          studentId_courseId: {
            studentId: decoded.id,
            courseId: assignment.courseId,
          },
        },
      });

      if (!enrollment) {
        return NextResponse.json(
          { error: "您未注册此课程" },
          { status: 403 }
        );
      }
    }

    const submission = await prisma.submission.findFirst({
      where: {
        assignmentId,
        studentId: decoded.id,
      },
    });

    return NextResponse.json({
      ...assignment,
      submission,
    }, { status: 200 });
  } catch (error) {
    console.error("获取作业详情错误:", error);
    return NextResponse.json(
      { error: "服务器内部错误" },
      { status: 500 }
    );
  }
}
