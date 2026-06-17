import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import prisma from "@/lib/prisma";
import { verifyToken } from "@/lib/auth";

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const lessonId = searchParams.get("lessonId");
    const assignmentId = searchParams.get("assignmentId");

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

    const where: any = {
      studentId: decoded.id,
    };

    if (lessonId) {
      where.assignment = {
        lessonId: parseInt(lessonId),
      };
    }

    if (assignmentId) {
      where.assignmentId = parseInt(assignmentId);
    }

    const submissions = await prisma.submission.findMany({
      where,
      include: {
        assignment: {
          include: {
            lesson: {
              select: {
                id: true,
                title: true,
              },
            },
            course: {
              select: {
                id: true,
                title: true,
              },
            },
          },
        },
      },
      orderBy: {
        submittedAt: "desc",
      },
    });

    return NextResponse.json(submissions, { status: 200 });
  } catch (error) {
    console.error("Get submissions error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}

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
    const { assignmentId, fileUrl, fileName, fileType, comment } = body;

    if (!assignmentId || !fileUrl || !fileName || !fileType) {
      return NextResponse.json(
        { error: "Missing required fields" },
        { status: 400 }
      );
    }

    const assignment = await prisma.assignment.findUnique({
      where: { id: parseInt(assignmentId) },
    });

    if (!assignment) {
      return NextResponse.json(
        { error: "Assignment not found" },
        { status: 404 }
      );
    }

    const existingSubmission = await prisma.submission.findFirst({
      where: {
        assignmentId: parseInt(assignmentId),
        studentId: decoded.id,
      },
    });

    let submission;

    if (existingSubmission) {
      submission = await prisma.submission.update({
        where: { id: existingSubmission.id },
        data: {
          fileUrl,
          fileName,
          fileType,
          comment,
          status: "SUBMITTED",
          submittedAt: new Date(),
        },
        include: {
          assignment: {
            include: {
              lesson: { select: { id: true, title: true } },
              course: { select: { id: true, title: true } },
            },
          },
        },
      });
    } else {
      submission = await prisma.submission.create({
        data: {
          assignmentId: parseInt(assignmentId),
          studentId: decoded.id,
          fileUrl,
          fileName,
          fileType,
          comment,
          status: "SUBMITTED",
        },
        include: {
          assignment: {
            include: {
              lesson: { select: { id: true, title: true } },
              course: { select: { id: true, title: true } },
            },
          },
        },
      });
    }

    return NextResponse.json(submission, { status: 200 });
  } catch (error) {
    console.error("Create submission error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
