import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { getAuthenticatedUser } from "@/lib/auth";
import { UpdateAnnotationRequest } from "@/lib/types";

export const dynamic = 'force-dynamic';

export async function PUT(
  request: NextRequest,
  { params }: { params: { id: string; annotationId: string } }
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
    const annotationId = parseInt(params.annotationId);

    if (isNaN(sheetMusicId) || isNaN(annotationId)) {
      return NextResponse.json(
        { error: "Invalid ID" },
        { status: 400 }
      );
    }

    const annotation = await prisma.sheetAnnotation.findUnique({
      where: { id: annotationId },
    });

    if (!annotation) {
      return NextResponse.json(
        { error: "Annotation not found" },
        { status: 404 }
      );
    }

    if (annotation.sheetMusicId !== sheetMusicId) {
      return NextResponse.json(
        { error: "Annotation does not belong to this sheet music" },
        { status: 400 }
      );
    }

    if (annotation.userId !== user.id) {
      return NextResponse.json(
        { error: "You don't have permission to edit this annotation" },
        { status: 403 }
      );
    }

    const body = (await request.json()) as UpdateAnnotationRequest;

    const { text, color } = body;

    const updateData: any = {};
    if (text !== undefined) updateData.text = text;
    if (color !== undefined) updateData.color = color;

    const updatedAnnotation = await prisma.sheetAnnotation.update({
      where: { id: annotationId },
      data: updateData,
      include: {
        user: {
          select: {
            id: true,
            name: true,
          },
        },
      },
    });

    return NextResponse.json(updatedAnnotation, { status: 200 });
  } catch (error) {
    console.error("Update annotation error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string; annotationId: string } }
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
    const annotationId = parseInt(params.annotationId);

    if (isNaN(sheetMusicId) || isNaN(annotationId)) {
      return NextResponse.json(
        { error: "Invalid ID" },
        { status: 400 }
      );
    }

    const annotation = await prisma.sheetAnnotation.findUnique({
      where: { id: annotationId },
    });

    if (!annotation) {
      return NextResponse.json(
        { error: "Annotation not found" },
        { status: 404 }
      );
    }

    if (annotation.sheetMusicId !== sheetMusicId) {
      return NextResponse.json(
        { error: "Annotation does not belong to this sheet music" },
        { status: 400 }
      );
    }

    if (annotation.userId !== user.id) {
      return NextResponse.json(
        { error: "You don't have permission to delete this annotation" },
        { status: 403 }
      );
    }

    await prisma.sheetAnnotation.delete({
      where: { id: annotationId },
    });

    return NextResponse.json(
      { message: "Annotation deleted successfully" },
      { status: 200 }
    );
  } catch (error) {
    console.error("Delete annotation error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
