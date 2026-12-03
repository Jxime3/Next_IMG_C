"use client";

import Image from "next/image";
import Link from "next/link";
import {
  Aperture,
  ArrowUpRight,
  ImagePlus,
  LoaderCircle,
  Pencil,
  Plus,
  Search,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
import { useDeferredValue, useEffect, useState, type FormEvent } from "react";
import { toast } from "sonner";

type GalleryImage = {
  id: string;
  title: string;
  description: string;
  imageUrl: string;
  createdAt: string;
};

type ApiResult = { error?: string; warning?: string; image?: GalleryImage };

function getErrorMessage(payload: ApiResult, fallback: string) {
  return payload.error ?? fallback;
}

export function Gallery() {
  const [images, setImages] = useState<GalleryImage[]>([]);
  const [search, setSearch] = useState("");
  const [deferredSearch, setDeferredSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [refreshKey, setRefreshKey] = useState(0);
  const [editing, setEditing] = useState<GalleryImage | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const deferredQuery = useDeferredValue(search);
  const isLoading = loading || deferredSearch !== search;

  useEffect(() => {
    const timeout = window.setTimeout(() => setDeferredSearch(deferredQuery), 180);
    return () => window.clearTimeout(timeout);
  }, [deferredQuery]);

  useEffect(() => {
    const controller = new AbortController();

    fetch(`/api/images?search=${encodeURIComponent(deferredSearch)}`, {
      signal: controller.signal,
    })
      .then(async (response) => {
        const payload = (await response.json()) as GalleryImage[] | ApiResult;
        if (!response.ok || !Array.isArray(payload)) {
          throw new Error(
            getErrorMessage(payload as ApiResult, "No se pudo cargar la galería."),
          );
        }
        setImages(payload);
      })
      .catch((error: unknown) => {
        if (error instanceof Error && error.name !== "AbortError") {
          setLoadError(error.message);
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, [deferredSearch, refreshKey]);

  function refreshGallery() {
    setLoading(true);
    setLoadError("");
    setRefreshKey((value) => value + 1);
  }

  function openCreateForm() {
    setEditing(null);
    setFormOpen(true);
  }

  function openEditForm(image: GalleryImage) {
    setEditing(image);
    setFormOpen(true);
  }

  async function deleteImage(image: GalleryImage) {
    if (!window.confirm(`¿Eliminar “${image.title}” de la galería?`)) return;

    try {
      const response = await fetch(`/api/images/${image.id}`, { method: "DELETE" });
      const payload = (await response.json()) as ApiResult;
      if (!response.ok) throw new Error(getErrorMessage(payload, "No se pudo eliminar."));
      toast.success("Imagen eliminada");
      if (payload.warning) toast.warning(payload.warning);
      refreshGallery();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "No se pudo eliminar.");
    }
  }

  function handleSaved(warning?: string) {
    setFormOpen(false);
    setEditing(null);
    refreshGallery();
    toast.success(editing ? "Cambios guardados" : "Imagen añadida a la galería");
    if (warning) toast.warning(warning);
  }

  return (
    <main className="page-shell min-h-screen">
      <header className="border-b border-[#e8e9e4] bg-[#f7f7f4]/90">
        <div className="mx-auto flex max-w-[1480px] items-center justify-between px-5 py-5 sm:px-8 lg:px-12">
          <Link href="/" className="flex items-center gap-2.5" aria-label="Luma, inicio">
            <span className="flex size-9 items-center justify-center rounded-full bg-[#20211f] text-[#c5f06b]">
              <Aperture size={20} strokeWidth={1.8} />
            </span>
            <span className="text-[17px] font-bold tracking-[0.18em]">LUMA</span>
            <span className="ml-1 hidden border-l border-[#d9dbd3] pl-3 text-xs tracking-wide text-[#81847d] sm:inline">
              VISUAL JOURNAL
            </span>
          </Link>
          <div className="flex items-center gap-3">
            <span className="hidden text-sm text-[#81847d] sm:inline">
              Tu espacio de inspiración
            </span>
            <button
              onClick={openCreateForm}
              className="inline-flex h-10 items-center gap-2 rounded-full bg-[#20211f] px-4 text-sm font-semibold text-white transition hover:bg-[#40423c] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#20211f]"
            >
              <Plus size={16} />
              <span className="hidden sm:inline">Añadir imagen</span>
              <span className="sm:hidden">Añadir</span>
            </button>
          </div>
        </div>
      </header>

      <section className="mx-auto max-w-[1480px] px-5 pb-16 pt-12 sm:px-8 sm:pt-16 lg:px-12">
        <div className="mb-10 flex flex-col gap-8 lg:mb-12 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl">
            <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-[#dfe0d9] bg-white/70 px-3 py-1.5 text-[11px] font-semibold tracking-[0.14em] text-[#666a60]">
              <Sparkles size={13} className="text-[#829f3e]" />
              COLECCIÓN PERSONAL
            </div>
            <h1 className="text-4xl font-semibold tracking-[-0.055em] text-[#20211f] sm:text-5xl lg:text-[60px]">
              Un lugar para
              <br className="hidden sm:block" /> guardar lo que inspira<span className="text-[#8eaa4b]">.</span>
            </h1>
            <p className="mt-4 max-w-lg text-base leading-7 text-[#777a72] sm:text-[17px]">
              Tu selección visual, siempre en evolución. Sube, organiza y vuelve a
              encontrar tus ideas favoritas.
            </p>
          </div>

          <div className="flex w-full flex-col gap-3 sm:flex-row lg:w-auto lg:items-center">
            <div className="flex h-12 min-w-0 items-center gap-3 rounded-full border border-[#e2e3dd] bg-white px-4 shadow-[0_2px_8px_rgba(27,30,22,0.025)] focus-within:border-[#a9bd7a] sm:w-[300px]">
              <Search size={17} className="shrink-0 text-[#898c84]" />
              <input
                type="search"
                value={search}
                onChange={(event) => {
                  setLoading(true);
                  setLoadError("");
                  setSearch(event.target.value);
                }}
                placeholder="Buscar por título..."
                aria-label="Buscar imágenes por título"
                className="w-full bg-transparent text-sm outline-none placeholder:text-[#a0a29b]"
              />
              {search && (
                <button
                  type="button"
                  aria-label="Limpiar búsqueda"
                  onClick={() => setSearch("")}
                  className="text-[#858880] hover:text-[#20211f]"
                >
                  <X size={15} />
                </button>
              )}
            </div>
            <div className="hidden h-12 items-center rounded-full border border-[#e2e3dd] bg-white px-4 text-sm text-[#777a72] sm:flex">
              <span className="mr-2 font-semibold text-[#20211f]">
                {isLoading ? "—" : images.length}
              </span>
              {images.length === 1 ? "imagen" : "imágenes"}
            </div>
          </div>
        </div>

        {loadError && (
          <div
            role="alert"
            className="mb-7 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-red-200 bg-red-50 px-5 py-4 text-sm text-red-800"
          >
            <span>{loadError}</span>
            <button
              className="font-semibold underline underline-offset-2"
              onClick={refreshGallery}
            >
              Reintentar
            </button>
          </div>
        )}

        <div className="mb-5 flex items-center justify-between border-b border-[#e2e3dd] pb-4">
          <h2 className="text-sm font-semibold tracking-wide text-[#55584f]">
            {search ? "RESULTADOS" : "TU GALERÍA"}
          </h2>
          {!isLoading && (
            <span className="text-xs tracking-wide text-[#9a9c95]">
              {search ? `${images.length} coincidencias` : "ORDENADAS POR MÁS RECIENTES"}
            </span>
          )}
        </div>

        {isLoading ? (
          <div className="grid grid-cols-1 gap-x-5 gap-y-8 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {Array.from({ length: 8 }, (_, index) => (
              <div key={index} className="animate-pulse">
                <div className="skeleton aspect-[4/3] rounded-[18px]" />
                <div className="skeleton mt-4 h-4 w-2/3 rounded-full" />
                <div className="skeleton mt-2 h-3 w-full rounded-full" />
                <div className="skeleton mt-1.5 h-3 w-4/5 rounded-full" />
              </div>
            ))}
          </div>
        ) : images.length > 0 ? (
          <div className="grid grid-cols-1 gap-x-5 gap-y-8 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {images.map((image, index) => (
              <article
                key={image.id}
                className="gallery-card group min-w-0"
                style={{ animationDelay: `${Math.min(index, 8) * 35}ms` }}
              >
                <div className="relative aspect-[4/3] overflow-hidden rounded-[18px] bg-[#e7e8e1]">
                  <Image
                    src={image.imageUrl}
                    alt={image.title}
                    fill
                    unoptimized
                    sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
                    className="object-cover transition duration-500 ease-out group-hover:scale-[1.035]"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/25 via-transparent to-transparent opacity-0 transition-opacity group-hover:opacity-100" />
                  <div className="absolute right-3 top-3 flex translate-y-1 gap-2 opacity-0 transition duration-200 group-hover:translate-y-0 group-hover:opacity-100 focus-within:translate-y-0 focus-within:opacity-100">
                    <button
                      onClick={() => openEditForm(image)}
                      aria-label={`Editar ${image.title}`}
                      className="flex size-9 items-center justify-center rounded-full bg-white/95 text-[#30322d] shadow-sm transition hover:bg-[#c5f06b]"
                    >
                      <Pencil size={15} />
                    </button>
                    <button
                      onClick={() => void deleteImage(image)}
                      aria-label={`Eliminar ${image.title}`}
                      className="flex size-9 items-center justify-center rounded-full bg-white/95 text-[#30322d] shadow-sm transition hover:bg-red-100 hover:text-red-700"
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                  <a
                    href={image.imageUrl}
                    target="_blank"
                    rel="noreferrer"
                    aria-label={`Abrir imagen ${image.title} en una pestaña nueva`}
                    className="absolute bottom-3 right-3 flex size-9 translate-y-1 items-center justify-center rounded-full bg-white/95 text-[#30322d] opacity-0 shadow-sm transition duration-200 hover:bg-[#c5f06b] group-hover:translate-y-0 group-hover:opacity-100"
                  >
                    <ArrowUpRight size={16} />
                  </a>
                </div>
                <div className="px-0.5 pt-4">
                  <h3 className="truncate text-[15px] font-semibold tracking-[-0.015em] text-[#262722]">
                    {image.title}
                  </h3>
                  <p className="mt-1.5 line-clamp-2 min-h-10 text-[13px] leading-5 text-[#85877f]">
                    {image.description}
                  </p>
                </div>
              </article>
            ))}
          </div>
        ) : (
          <div className="flex min-h-[300px] flex-col items-center justify-center rounded-[24px] border border-dashed border-[#d6d8d0] bg-white/45 px-6 py-12 text-center">
            <div className="mb-5 flex size-14 items-center justify-center rounded-2xl bg-[#eaf2db] text-[#718a3d]">
              {search ? <Search size={23} /> : <ImagePlus size={24} />}
            </div>
            <h3 className="text-lg font-semibold tracking-tight text-[#30322d]">
              {search ? "No encontramos coincidencias" : "Tu galería empieza aquí"}
            </h3>
            <p className="mt-2 max-w-sm text-sm leading-6 text-[#85877f]">
              {search
                ? "Prueba con otro título o limpia la búsqueda para ver todas tus imágenes."
                : "Sube esa primera imagen que te gustaría tener siempre a mano."}
            </p>
            {search ? (
              <button
                onClick={() => setSearch("")}
                className="mt-5 text-sm font-semibold text-[#5b7132] hover:underline"
              >
                Limpiar búsqueda
              </button>
            ) : (
              <button
                onClick={openCreateForm}
                className="mt-6 inline-flex h-11 items-center gap-2 rounded-full bg-[#20211f] px-5 text-sm font-semibold text-white transition hover:bg-[#40423c]"
              >
                <Plus size={16} />
                Añadir primera imagen
              </button>
            )}
          </div>
        )}

        <footer className="mt-16 flex items-center justify-between border-t border-[#e2e3dd] pt-5 text-xs tracking-wide text-[#999b94]">
          <span>LUMA VISUAL JOURNAL</span>
          <span>HECHO PARA INSPIRAR</span>
        </footer>
      </section>

      {formOpen && (
        <ImageForm
          image={editing}
          onClose={() => {
            setFormOpen(false);
            setEditing(null);
          }}
          onSaved={handleSaved}
        />
      )}
    </main>
  );
}

function ImageForm({
  image,
  onClose,
  onSaved,
}: {
  image: GalleryImage | null;
  onClose: () => void;
  onSaved: (warning?: string) => void;
}) {
  const [title, setTitle] = useState(image?.title ?? "");
  const [description, setDescription] = useState(image?.description ?? "");
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState(image?.imageUrl ?? "");
  const [busy, setBusy] = useState(false);

  useEffect(
    () => () => {
      if (preview.startsWith("blob:")) URL.revokeObjectURL(preview);
    },
    [preview],
  );

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);

    try {
      const formData = new FormData();
      formData.set("title", title);
      formData.set("description", description);
      if (file) formData.set("image", file);

      const response = await fetch(image ? `/api/images/${image.id}` : "/api/images", {
        method: image ? "PATCH" : "POST",
        body: formData,
      });
      const payload = (await response.json()) as ApiResult;
      if (!response.ok) {
        throw new Error(getErrorMessage(payload, "No se pudo guardar la imagen."));
      }
      onSaved(payload.warning);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "No se pudo guardar la imagen.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div
      className="modal-enter fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-[#1e201c]/45 p-4 backdrop-blur-[3px]"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !busy) onClose();
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="image-form-title"
        className="my-auto w-full max-w-[520px] rounded-[24px] bg-[#fbfbf8] p-5 shadow-[0_24px_90px_rgba(24,27,19,0.2)] sm:p-7"
      >
        <div className="mb-6 flex items-start justify-between">
          <div>
            <p className="text-[11px] font-semibold tracking-[0.15em] text-[#7b8e4a]">
              {image ? "ACTUALIZAR COLECCIÓN" : "NUEVA PIEZA"}
            </p>
            <h2
              id="image-form-title"
              className="mt-2 text-2xl font-semibold tracking-[-0.04em] text-[#242520]"
            >
              {image ? "Editar imagen" : "Añadir a la galería"}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={busy}
            aria-label="Cerrar formulario"
            className="flex size-9 items-center justify-center rounded-full bg-[#f0f1eb] text-[#666960] transition hover:bg-[#e6e8df] disabled:opacity-50"
          >
            <X size={18} />
          </button>
        </div>

        <form onSubmit={submit} className="space-y-5">
          <label className="block cursor-pointer">
            <span className="mb-2 block text-sm font-semibold text-[#393b35]">Imagen</span>
            <span className="relative flex aspect-[1.9/1] w-full items-center justify-center overflow-hidden rounded-2xl border border-dashed border-[#cfd2c5] bg-[#f1f2ed] transition hover:border-[#94a66d]">
              {preview ? (
                <Image
                  src={preview}
                  alt="Vista previa de la imagen"
                  fill
                  unoptimized
                  sizes="480px"
                  className="object-cover"
                />
              ) : (
                <span className="flex flex-col items-center gap-2 text-center">
                  <span className="flex size-10 items-center justify-center rounded-xl bg-white text-[#778c49] shadow-sm">
                    <ImagePlus size={20} />
                  </span>
                  <span className="text-sm font-semibold text-[#4c4f46]">
                    Selecciona una imagen
                  </span>
                  <span className="text-xs text-[#8e9089]">JPG, PNG, WebP, AVIF o GIF · máx. 4 MB</span>
                </span>
              )}
              {preview && (
                <span className="absolute bottom-3 right-3 rounded-full bg-white/95 px-3 py-1.5 text-xs font-semibold text-[#404239] shadow">
                  Cambiar imagen
                </span>
              )}
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp,image/avif,image/gif"
                required={!image}
                onChange={(event) => {
                  const selectedFile = event.target.files?.[0] ?? null;
                  setFile(selectedFile);
                  setPreview(
                    selectedFile ? URL.createObjectURL(selectedFile) : image?.imageUrl ?? "",
                  );
                }}
                className="sr-only"
                aria-label="Seleccionar archivo de imagen"
              />
            </span>
          </label>

          <div>
            <label htmlFor="image-title" className="mb-2 block text-sm font-semibold text-[#393b35]">
              Título
            </label>
            <input
              id="image-title"
              required
              maxLength={120}
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              placeholder="Ej. Luz de domingo"
              className="h-11 w-full rounded-xl border border-[#e0e1da] bg-white px-3.5 text-sm outline-none transition placeholder:text-[#a5a79f] focus:border-[#9db46b] focus:ring-3 focus:ring-[#dce9c2]/60"
            />
          </div>

          <div>
            <div className="mb-2 flex items-center justify-between">
              <label htmlFor="image-description" className="text-sm font-semibold text-[#393b35]">
                Descripción
              </label>
              <span className="text-xs text-[#a0a29b]">{description.length}/1200</span>
            </div>
            <textarea
              id="image-description"
              required
              maxLength={1200}
              rows={3}
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              placeholder="¿Qué te llamó la atención?"
              className="w-full resize-y rounded-xl border border-[#e0e1da] bg-white px-3.5 py-3 text-sm leading-5 outline-none transition placeholder:text-[#a5a79f] focus:border-[#9db46b] focus:ring-3 focus:ring-[#dce9c2]/60"
            />
          </div>

          <div className="flex justify-end gap-3 border-t border-[#e8e9e4] pt-5">
            <button
              type="button"
              disabled={busy}
              onClick={onClose}
              className="h-11 rounded-full px-5 text-sm font-semibold text-[#666960] transition hover:bg-[#f0f1eb] disabled:opacity-50"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={busy}
              className="inline-flex h-11 min-w-[142px] items-center justify-center gap-2 rounded-full bg-[#20211f] px-5 text-sm font-semibold text-white transition hover:bg-[#40423c] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {busy ? (
                <>
                  <LoaderCircle size={16} className="animate-spin" />
                  Guardando...
                </>
              ) : (
                <>{image ? "Guardar cambios" : "Añadir imagen"}</>
              )}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
