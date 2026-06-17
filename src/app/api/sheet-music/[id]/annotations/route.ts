import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { getAuthenticatedUser } from "@/lib/auth";
import { CreateAnnotationRequest } from "@/lib/types";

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
    });

    if (!sheetMusic) {
      return NextResponse.json(
        { error: "Sheet music not found" },
        { status: 404 }
      );
    }

    const annotations = await prisma.sheetAnnotation.findMany({
      where: { sheetMusicId },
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
    });

    return NextResponse.json(annotations, { status: 200 });
  } catch (error) {
    console.error("Get annotations error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}

export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const authResult = await getAuthenticatedUser(request);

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

    const sheetMusic = await prisma.sheetMusic.findUnique({
      where: { id: sheetMusicId },
    });

    if (!sheetMusic) {
      return NextResponse.json(
        { error: "Sheet music not found" },
        { status: 404 }
      );
    }

    const body = (await request.json()) as CreateAnnotationRequest;

    const { pageNumber, xPosition, yPosition, text, color } = body;

    if (pageNumber === undefined || xPosition === undefined || yPosition === undefined || !text || !color) {
      return NextResponse.json(
        { error: "Missing required fields" },
        { status: 400 }
      );
    }

    if (pageNumber < 1 || pageNumber > sheetMusic.pageCount) {
      return NextResponse.json(
        { error: `Page number must be between 1 and ${sheetMusic.pageCount}` },
        { status: 400 }
      );
    }

    if (xPosition < 0 || xPosition > 100 || yPosition < 0 || yPosition > 100) {
      return NextResponse.json(
        { error: "Position values must be between 0 and 100" },
        { status: 400 }
      );
    }

    const annotation = await prisma.sheetAnnotation.create({
      data: {
        sheetMusicId,
        userId: user.id,
        pageNumber,
        xPosition,
        yPosition,
        text,
        color,
      },
      include: {
        user: {
          select: {
            id: true,
            name: true,
          },
        },
      },
    });

    return NextResponse.json(annotation, { status: 201 });
  } catch (error) {
    console.error("Create annotation error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
