import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { getAuthenticatedUser } from "@/lib/auth";
import { UserRole, UpdateSheetMusicRequest } from "@/lib/types";

export const dynamic = 'force-dynamic';

export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const sheetMusicId = parseInt(params.id);

    if (isNaN(sheetMusicId)) {
      return NextResponse.json(
        { error: "Invalid sheet music ID" },
        { status: 400 }
      );
    }

    const sheetMusic = await prisma.sheetMusic.findUnique({
      where: { id: sheetMusicId },
      include: {
        uploader: {
          select: {
            id: true,
            name: true,
            avatarUrl: true,
          },
        },
        lesson: {
          select: {
            id: true,
            title: true,
            course: {
              select: {
                id: true,
                title: true,
              },
            },
          },
        },
        annotations: {
          include: {
            user: {
              select: {
                id: true,
                name: true,
              },
            },
          },
          orderBy: {
            createdAt: "desc",
          },
        },
      },
    });

    if (!sheetMusic) {
      return NextResponse.json(
        { error: "Sheet music not found" },
        { status: 404 }
      );
    }

    return NextResponse.json(sheetMusic, { status: 200 });
  } catch (error) {
    console.error("Get sheet music detail error:", error);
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
    const sheetMusicId = parseInt(params.id);

    if (isNaN(sheetMusicId)) {
      return NextResponse.json(
        { error: "Invalid sheet music ID" },
        { status: 400 }
      );
    }

    const existingSheetMusic = await prisma.sheetMusic.findUnique({
      where: { id: sheetMusicId },
    });

    if (!existingSheetMusic) {
      return NextResponse.json(
        { error: "Sheet music not found" },
        { status: 404 }
      );
    }

    if (existingSheetMusic.uploaderId !== user.id) {
      return NextResponse.json(
        { error: "You don't have permission to edit this sheet music" },
        { status: 403 }
      );
    }

    const body = (await request.json()) as UpdateSheetMusicRequest;

    const { title, description, pdfUrl, instrument, difficulty, pageCount, lessonId } = body;

    if (lessonId !== undefined && lessonId !== null) {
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

    const updateData: any = {};
    if (title !== undefined) updateData.title = title;
    if (description !== undefined) updateData.description = description;
    if (pdfUrl !== undefined) updateData.pdfUrl = pdfUrl;
    if (instrument !== undefined) updateData.instrument = instrument;
    if (difficulty !== undefined) updateData.difficulty = difficulty;
    if (pageCount !== undefined) updateData.pageCount = pageCount;
    if (lessonId !== undefined) updateData.lessonId = lessonId;

    const updatedSheetMusic = await prisma.sheetMusic.update({
      where: { id: sheetMusicId },
      data: updateData,
    });

    return NextResponse.json(updatedSheetMusic, { status: 200 });
  } catch (error) {
    console.error("Update sheet music error:", error);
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
    const sheetMusicId = parseInt(params.id);

    if (isNaN(sheetMusicId)) {
      return NextResponse.json(
        { error: "Invalid sheet music ID" },
        { status: 400 }
      );
    }

    const existingSheetMusic = await prisma.sheetMusic.findUnique({
      where: { id: sheetMusicId },
    });

    if (!existingSheetMusic) {
      return NextResponse.json(
        { error: "Sheet music not found" },
        { status: 404 }
      );
    }

    if (existingSheetMusic.uploaderId !== user.id) {
      return NextResponse.json(
        { error: "You don't have permission to delete this sheet music" },
        { status: 403 }
      );
    }

    await prisma.sheetAnnotation.deleteMany({
      where: { sheetMusicId },
    });

    await prisma.sheetMusic.delete({
      where: { id: sheetMusicId },
    });

    return NextResponse.json(
      { message: "Sheet music deleted successfully" },
      { status: 200 }
    );
  } catch (error) {
    console.error("Delete sheet music error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
