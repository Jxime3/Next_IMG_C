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

export async function GET(request: Request) {
  try {
    const search = new URL(request.url).searchParams.get("search")?.trim() ?? "";
    if (search.length > 120) {
      return NextResponse.json({ error: "La búsqueda es demasiado larga." }, { status: 400 });
    }

    const images = await prisma.galleryImage.findMany({
      where: search ? { title: { contains: search, mode: "insensitive" } } : undefined,
      orderBy: { createdAt: "desc" },
    });

    return NextResponse.json(images);
  } catch (error) {
    console.error("Failed to load gallery images", error);
    return NextResponse.json(
      { error: "No se pudo cargar la galería. Comprueba la conexión con PostgreSQL." },
      { status: 500 },
    );
  }
}

export async function POST(request: Request) {
  let uploadedUrl: string | undefined;

  try {
    const formData = await request.formData();
    const fields = parseGalleryFields(formData);
    const file = getImageFile(formData, true);
    if (!file) throw new InputError("Selecciona una imagen desde tu dispositivo.");

    const blob = await uploadGalleryImage(file);
    uploadedUrl = blob.url;

    const image = await prisma.galleryImage.create({
      data: { ...fields, imageUrl: blob.url },
    });
    return NextResponse.json(image, { status: 201 });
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
    console.error("Failed to create gallery image", error);
    return NextResponse.json(
      { error: "No se pudo guardar la imagen. Revisa la configuración del servicio." },
      { status: 500 },
    );
  }
}
