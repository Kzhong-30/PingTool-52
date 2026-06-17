import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import prisma from "@/lib/prisma";
import { verifyToken } from "@/lib/auth";

export const dynamic = 'force-dynamic';

export async function POST(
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

    const submissionId = parseInt(params.id);

    const existingSubmission = await prisma.submission.findUnique({
      where: { id: submissionId },
      include: {
        assignment: {
          include: {
            course: true,
          },
        },
      },
    });

    if (!existingSubmission) {
      return NextResponse.json(
        { error: "提交不存在" },
        { status: 404 }
      );
    }

    if (existingSubmission.assignment.course.teacherId !== decoded.id) {
      return NextResponse.json(
        { error: "您无权为此提交评分" },
        { status: 403 }
      );
    }

    const body = await request.json();
    const { grade, feedback, status } = body;

    if (grade === undefined || grade < 0 || grade > 100) {
      return NextResponse.json(
        { error: "分数必须在 0-100 之间" },
        { status: 400 }
      );
    }

    if (!status || !["GRADED", "RESUBMIT"].includes(status)) {
      return NextResponse.json(
        { error: "状态必须是 GRADED 或 RESUBMIT" },
        { status: 400 }
      );
    }

    const updatedSubmission = await prisma.submission.update({
      where: { id: submissionId },
      data: {
        grade: parseInt(grade),
        feedback: feedback || null,
        status,
        gradedById: decoded.id,
        gradedAt: new Date(),
      },
      include: {
        student: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
        assignment: {
          include: {
            course: {
              select: {
                id: true,
                title: true,
              },
            },
          },
        },
        gradedBy: {
          select: {
            id: true,
            name: true,
          },
        },
      },
    });

    return NextResponse.json(updatedSubmission, { status: 200 });
  } catch (error) {
    console.error("评分错误:", error);
    return NextResponse.json(
      { error: "服务器内部错误" },
      { status: 500 }
    );
  }
}
