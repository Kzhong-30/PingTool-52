import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import prisma from "@/lib/prisma";
import { verifyToken } from "@/lib/auth";

export const dynamic = 'force-dynamic';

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

    const enrollments = await prisma.enrollment.findMany({
      where: {
        studentId: decoded.id,
      },
      select: {
        courseId: true,
      },
    });

    const courseIds = enrollments.map((e) => e.courseId);

    const assignments = await prisma.assignment.findMany({
      where: {
        courseId: {
          in: courseIds,
        },
        OR: [
          { dueDate: null },
          { dueDate: { gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) } },
        ],
      },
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
      },
      orderBy: {
        dueDate: {
          sort: "asc",
          nulls: "last",
        },
      },
    });

    const assignmentsWithSubmissions = await Promise.all(
      assignments.map(async (assignment) => {
        const submission = await prisma.submission.findFirst({
          where: {
            assignmentId: assignment.id,
            studentId: decoded.id,
          },
          orderBy: {
            submittedAt: "desc",
          },
        });

        return {
          ...assignment,
          submission,
        };
      })
    );

    const pendingAssignments = assignmentsWithSubmissions.filter(
      (a) => !a.submission || a.submission.status === "RESUBMIT"
    );

    return NextResponse.json(pendingAssignments, { status: 200 });
  } catch (error) {
    console.error("Get upcoming assignments error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
