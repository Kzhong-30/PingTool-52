import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import prisma from "@/lib/prisma";
import { verifyToken } from "@/lib/auth";
import { InstrumentType, DifficultyLevel } from "@/generated/prisma/enums";

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const instrument = searchParams.get("instrument") as InstrumentType | null;
    const difficulty = searchParams.get("difficulty") as DifficultyLevel | null;
    const search = searchParams.get("search");

    const where: any = {
      isPublished: true,
    };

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
        { teacher: { name: { contains: search } } },
      ];
    }

    const courses = await prisma.course.findMany({
      where,
      include: {
        teacher: {
          select: {
            id: true,
            name: true,
            avatarUrl: true,
            bio: true,
          },
        },
        lessons: {
          select: {
            id: true,
          },
        },
      },
      orderBy: {
        createdAt: "desc",
      },
    });

    const coursesWithLessonCount = courses.map((course) => ({
      ...course,
      lessonCount: course.lessons.length,
      lessons: undefined,
    }));

    return NextResponse.json(coursesWithLessonCount, { status: 200 });
  } catch (error) {
    console.error("Get courses error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
