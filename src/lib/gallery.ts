import { put } from "@vercel/blob";
import { randomUUID } from "node:crypto";

const MAX_IMAGE_SIZE = 4 * 1024 * 1024;
const IMAGE_TYPES: Record<string, string> = {
  "image/avif": "avif",
  "image/gif": "gif",
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

export class InputError extends Error {}

export class BlobConfigurationError extends Error {}

export function parseGalleryFields(formData: FormData) {
  const title = formData.get("title");
  const description = formData.get("description");

  if (typeof title !== "string" || typeof description !== "string") {
    throw new InputError("Completa el título y la descripción.");
  }

  const normalizedTitle = title.trim();
  const normalizedDescription = description.trim();
  if (!normalizedTitle || !normalizedDescription) {
    throw new InputError("El título y la descripción son obligatorios.");
  }
  if (normalizedTitle.length > 120 || normalizedDescription.length > 1200) {
    throw new InputError("El título o la descripción superan el límite permitido.");
  }

  return { title: normalizedTitle, description: normalizedDescription };
}

export function getImageFile(formData: FormData, required: boolean): File | null {
  const value = formData.get("image");
  if (value === null && !required) return null;
  if (!(value instanceof File) || value.size === 0) {
    throw new InputError("Selecciona una imagen desde tu dispositivo.");
  }
  if (!IMAGE_TYPES[value.type]) {
    throw new InputError("Formato no compatible. Usa JPG, PNG, WebP, AVIF o GIF.");
  }
  if (value.size > MAX_IMAGE_SIZE) {
    throw new InputError("La imagen debe pesar 4 MB o menos.");
  }

  return value;
}

export async function uploadGalleryImage(file: File) {
  if (!process.env.BLOB_READ_WRITE_TOKEN) {
    throw new BlobConfigurationError(
      "El almacenamiento no está configurado. Define BLOB_READ_WRITE_TOKEN.",
    );
  }

  const extension = IMAGE_TYPES[file.type];
  return put(`gallery/${randomUUID()}.${extension}`, file, {
    access: "public",
    contentType: file.type,
    addRandomSuffix: false,
  });
}
