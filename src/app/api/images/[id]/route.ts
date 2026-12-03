import { del } from "@vercel/blob";
import { NextResponse } from "next/server";
import {
  BlobConfigurationError,
  getImageFile,
  InputError,
  parseGalleryFields,
  uploadGalleryImage,
} from "@/lib/gallery";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type RouteContext = { params: Promise<{ id: string }> };

export async function PATCH(request: Request, context: RouteContext) {
  let uploadedUrl: string | undefined;

  try {
    const { id } = await context.params;
    const existing = await prisma.galleryImage.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: "La imagen ya no existe." }, { status: 404 });
    }

    const formData = await request.formData();
    const fields = parseGalleryFields(formData);
    const file = getImageFile(formData, false);
    let imageUrl = existing.imageUrl;
    if (file) {
      const blob = await uploadGalleryImage(file);
      imageUrl = blob.url;
      uploadedUrl = blob.url;
    }

    const image = await prisma.galleryImage.update({
      where: { id },
      data: { ...fields, imageUrl },
    });

    let warning: string | undefined;
    if (uploadedUrl) {
      try {
        await del(existing.imageUrl);
      } catch (error) {
        console.error("Failed to remove replaced gallery image from Blob", error);
        warning = "Los cambios se guardaron, pero no se pudo retirar la imagen anterior.";
      }
    }
    return NextResponse.json({ image, warning });
  } catch (error) {
    if (uploadedUrl) {
      try {
        await del(uploadedUrl);
      } catch (cleanupError) {
        console.error("Failed to clean up an unlinked gallery image", cleanupError);
      }
    }
    if (error instanceof InputError) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    if (error instanceof BlobConfigurationError) {
      return NextResponse.json({ error: error.message }, { status: 503 });
    }
    console.error("Failed to update gallery image", error);
    return NextResponse.json(
      { error: "No se pudo actualizar la imagen. Revisa la configuración del servicio." },
      { status: 500 },
    );
  }
}

export async function DELETE(_request: Request, context: RouteContext) {
  try {
    const { id } = await context.params;
    const existing = await prisma.galleryImage.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: "La imagen ya no existe." }, { status: 404 });
    }

    await prisma.galleryImage.delete({ where: { id } });
    let warning: string | undefined;
    try {
      await del(existing.imageUrl);
    } catch (error) {
      console.error("Failed to remove deleted gallery image from Blob", error);
      warning = "El registro se eliminó, pero no se pudo retirar la imagen de Blob.";
    }

    return NextResponse.json({ warning });
  } catch (error) {
    console.error("Failed to delete gallery image", error);
    return NextResponse.json(
      { error: "No se pudo eliminar la imagen." },
      { status: 500 },
    );
  }
}
