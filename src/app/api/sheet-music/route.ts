import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { getAuthenticatedUser } from "@/lib/auth";
import { UserRole, InstrumentType, DifficultyLevel, CreateSheetMusicRequest } from "@/lib/types";

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const instrument = searchParams.get("instrument") as InstrumentType | null;
    const difficulty = searchParams.get("difficulty") as DifficultyLevel | null;
    const search = searchParams.get("search");

    const where: any = {};

    if (instrument) {
      where.instrument = instrument;
    }

    if (difficulty) {
      where.difficulty = difficulty;
    }

    if (search) {
      where.OR = [
        { title: { contains: search } },
        { description: { contains: search } },
        { uploader: { name: { contains: search } } },
      ];
    }

    const sheetMusic = await prisma.sheetMusic.findMany({
      where,
      include: {
        uploader: {
          select: {
            id: true,
            name: true,
          },
        },
        _count: {
          select: { annotations: true },
        },
      },
      orderBy: {
        createdAt: "desc",
      },
    });

    return NextResponse.json(sheetMusic, { status: 200 });
  } catch (error) {
    console.error("Get sheet music error:", error);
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

    const body = (await request.json()) as CreateSheetMusicRequest;

    const {
      title,
      description,
      pdfUrl,
      instrument,
      difficulty,
      pageCount,
      lessonId,
    } = body;

    if (!title || !pdfUrl || !instrument || !difficulty || !pageCount) {
      return NextResponse.json(
        { error: "Missing required fields" },
        { status: 400 }
      );
    }

    if (lessonId) {
      const lesson = await prisma.lesson.findUnique({
        where: { id: lessonId },
        include: { course: true },
      });

      if (!lesson) {
        return NextResponse.json(
          { error: "Lesson not found" },
          { status: 404 }
        );
      }

      if (lesson.course.teacherId !== user.id) {
        return NextResponse.json(
          { error: "You don't have permission to add sheet music to this lesson" },
          { status: 403 }
        );
      }
    }

    const sheetMusic = await prisma.sheetMusic.create({
      data: {
        title,
        description,
        pdfUrl,
        instrument,
        difficulty,
        pageCount,
        lessonId: lessonId || null,
        uploaderId: user.id,
      },
    });

    return NextResponse.json(sheetMusic, { status: 201 });
  } catch (error) {
    console.error("Create sheet music error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
