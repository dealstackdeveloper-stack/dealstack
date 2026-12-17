
"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import toast from "react-hot-toast";

type SpecificationMap = Record<string, string>;
type Variant = {
  name: string;
  value: string;
  colorHex: string;
  image: string;
  galleryImages: string[];
};

type BrandRow = { brand_name: string };

const inputClass =
  "w-full rounded-xl border border-gray-700 bg-gray-900 p-4 text-white placeholder:text-gray-500 focus:border-yellow-400 focus:outline-none";
const labelClass = "mb-2 block text-sm font-medium text-gray-200";
const sectionClass =
  "space-y-5 rounded-2xl border border-gray-800 bg-[#101827] p-6";

const categories = [
  "Surveillance Systems",
  "Networking Switches & Routers",
  "Surveillance Hard Disk",
  "Gadget & Accessories",
];

function linesToArray(value: string): string[] {
  return value
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);
}

function parseSpecifications(value: string): {
  specifications: SpecificationMap;
  invalidLines: string[];
} {
  const specifications: SpecificationMap = {};
  const invalidLines: string[] = [];

  for (const line of linesToArray(value)) {
    const separators = [" - ", " – ", " — ", ": "];
    const separator = separators.find((item) => line.includes(item));

    if (!separator) {
      invalidLines.push(line);
      continue;
    }

    const separatorIndex = line.indexOf(separator);
    const name = line.slice(0, separatorIndex).trim();
    const specificationValue = line
      .slice(separatorIndex + separator.length)
      .trim();

    if (!name || !specificationValue) {
      invalidLines.push(line);
      continue;
    }

    specifications[name] = specificationValue;
  }

  return { specifications, invalidLines };
}

function imageExtension(file: File): string {
  const extension = file.name.split(".").pop()?.toLowerCase();
  if (extension && /^[a-z0-9]{2,5}$/.test(extension)) return extension;

  const mimeExtensions: Record<string, string> = {
    "image/jpeg": "jpg",
    "image/png": "png",
    "image/webp": "webp",
    "image/gif": "gif",
    "image/avif": "avif",
  };

  return mimeExtensions[file.type] || "jpg";
}

async function uploadProductImage(file: File): Promise<string> {
  if (!file.type.startsWith("image/")) {
    throw new Error("Please choose an image file.");
  }

  if (file.size > 10 * 1024 * 1024) {
    throw new Error("Each image must be 10 MB or smaller.");
  }

  const path = `products/${Date.now()}-${crypto.randomUUID()}.${imageExtension(file)}`;
  const { error } = await supabase.storage
    .from("product-images")
    .upload(path, file, {
      cacheControl: "3600",
      upsert: false,
      contentType: file.type,
    });

  if (error) throw error;

  const { data } = supabase.storage.from("product-images").getPublicUrl(path);
  return data.publicUrl;
}

function getPastedImageFile(event: React.ClipboardEvent<HTMLElement>): File | null {
  for (const item of Array.from(event.clipboardData.items)) {
    if (item.type.startsWith("image/")) {
      const file = item.getAsFile();
      if (file) return file;
    }
  }

  return Array.from(event.clipboardData.files).find((file) =>
    file.type.startsWith("image/")
  ) ?? null;
}

function getPastedImageUrl(event: React.ClipboardEvent<HTMLElement>): string {
  const plainText = event.clipboardData.getData("text/plain").trim();
  if (/^(https?:\/\/|\/)/i.test(plainText)) return plainText;

  const html = event.clipboardData.getData("text/html");
  const match = html.match(/<img[^>]+src=["']([^"']+)["']/i);
  return match?.[1] || "";
}

export default function NewProductPage() {
  const router = useRouter();

  const [title, setTitle] = useState("");
  const [brand, setBrand] = useState("");
  const [brands, setBrands] = useState<string[]>([]);
  const [showAddBrand, setShowAddBrand] = useState(false);
  const [newBrand, setNewBrand] = useState("");
  const [savingBrand, setSavingBrand] = useState(false);
  const [modelNumber, setModelNumber] = useState("");
  const [category, setCategory] = useState("");
  const [subcategory, setSubcategory] = useState("");

  const [image, setImage] = useState("");
  const [galleryImages, setGalleryImages] = useState<string[]>([]);
  const [galleryImageInput, setGalleryImageInput] = useState("");
  const [uploadingMainImage, setUploadingMainImage] = useState(false);
  const [uploadingGalleryImages, setUploadingGalleryImages] = useState(false);

  const [shortDescription, setShortDescription] = useState("");
  const [description, setDescription] = useState("");
  const [features, setFeatures] = useState("");
  const [specificationsText, setSpecificationsText] = useState("");
  const [variants, setVariants] = useState<Variant[]>([]);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let cancelled = false;

    async function loadBrands() {
      const [savedBrandsResult, existingProductsResult] = await Promise.all([
        supabase.from("product_brands").select("brand_name").order("brand_name"),
        supabase.from("products").select("brand"),
      ]);

      if (cancelled) return;

      const savedBrands = ((savedBrandsResult.data ?? []) as BrandRow[])
        .map((row) => row.brand_name)
        .filter(Boolean);
      const existingBrands = (existingProductsResult.data ?? [])
        .map((row: { brand?: string | null }) => row.brand?.trim() || "")
        .filter(Boolean);

      setBrands(
        Array.from(new Set([...savedBrands, ...existingBrands])).sort((a, b) =>
          a.localeCompare(b)
        )
      );
    }

    void loadBrands();
    return () => {
      cancelled = true;
    };
  }, []);

  function updateVariant(index: number, field: keyof Variant, value: string) {
    setVariants((current) =>
      current.map((variant, i) =>
        i === index ? { ...variant, [field]: value } : variant
      )
    );
  }

  async function saveBrand() {
    const cleanBrand = newBrand.trim();
    if (!cleanBrand) {
      toast.error("Enter a brand name first.");
      return;
    }

    setSavingBrand(true);
    try {
      const { error } = await supabase
        .from("product_brands")
        .upsert({ brand_name: cleanBrand }, { onConflict: "brand_name" });

      if (error) throw error;

      setBrands((current) =>
        Array.from(new Set([...current, cleanBrand])).sort((a, b) =>
          a.localeCompare(b)
        )
      );
      setBrand(cleanBrand);
      setNewBrand("");
      setShowAddBrand(false);
      toast.success("Brand saved to your brand list.");
    } catch (error) {
      console.error("Brand save error:", error);
      toast.error(
        error instanceof Error
          ? error.message
          : "Could not save the brand. Check the Supabase setup."
      );
    } finally {
      setSavingBrand(false);
    }
  }

  async function uploadMainImage(file?: File | null) {
    if (!file) return;
    setUploadingMainImage(true);
    try {
      const url = await uploadProductImage(file);
      setImage(url);
      toast.success("Main image uploaded.");
    } catch (error) {
      console.error("Main image upload error:", error);
      toast.error(error instanceof Error ? error.message : "Image upload failed.");
    } finally {
      setUploadingMainImage(false);
    }
  }

  async function uploadGalleryFiles(files: File[]) {
    const imageFiles = files.filter((file) => file.type.startsWith("image/"));
    if (!imageFiles.length) {
      toast.error("Choose one or more image files.");
      return;
    }

    setUploadingGalleryImages(true);
    try {
      const urls = await Promise.all(imageFiles.map(uploadProductImage));
      setGalleryImages((current) => [...current, ...urls]);
      toast.success(`${urls.length} gallery image(s) uploaded.`);
    } catch (error) {
      console.error("Gallery image upload error:", error);
      toast.error(error instanceof Error ? error.message : "Image upload failed.");
    } finally {
      setUploadingGalleryImages(false);
    }
  }

  async function handleMainPaste(event: React.ClipboardEvent<HTMLInputElement>) {
    const file = getPastedImageFile(event);
    if (file) {
      event.preventDefault();
      await uploadMainImage(file);
      return;
    }

    const pastedUrl = getPastedImageUrl(event);
    if (pastedUrl) setImage(pastedUrl);
  }

  async function handleGalleryPaste(event: React.ClipboardEvent<HTMLInputElement>) {
    const file = getPastedImageFile(event);
    if (file) {
      event.preventDefault();
      await uploadGalleryFiles([file]);
      return;
    }

    const pastedUrl = getPastedImageUrl(event);
    if (pastedUrl) setGalleryImageInput(pastedUrl);
  }

  function handleDrop(
    event: React.DragEvent<HTMLDivElement>,
    target: "main" | "gallery"
  ) {
    event.preventDefault();
    const files = Array.from(event.dataTransfer.files);
    if (target === "main") void uploadMainImage(files[0]);
    else void uploadGalleryFiles(files);
  }

  async function createDraft(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (saving) return;

    const cleanTitle = title.trim();
    const cleanCategory = category.trim();
    const cleanImage = image.trim();

    if (!cleanTitle || !cleanCategory || !cleanImage) {
      toast.error("Product title, category and main image are required.");
      return;
    }

    const { specifications, invalidLines } = parseSpecifications(specificationsText);
    if (invalidLines.length) {
      toast.error(
        `Use “Specification - Value” format. Check: ${invalidLines.slice(0, 2).join(", ")}`
      );
      return;
    }

    const cleanVariants = variants
      .filter((variant) => variant.name.trim() && variant.value.trim())
      .map((variant) => ({
        name: variant.name.trim(),
        value: variant.value.trim(),
        color_hex:
          variant.name.trim().toLowerCase() === "color"
            ? variant.colorHex.trim() || null
            : null,
        image: variant.image.trim() || null,
        gallery_images: variant.galleryImages,
      }));

    const slug = cleanTitle
      .toLowerCase()
      .normalize("NFKD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "");

    if (!slug) {
      toast.error("Enter a valid product title to generate its URL.");
      return;
    }

    setSaving(true);
    try {
      if (brand.trim()) {
        const { error: brandError } = await supabase
          .from("product_brands")
          .upsert({ brand_name: brand.trim() }, { onConflict: "brand_name" });
        if (brandError) throw brandError;
      }

      const { error } = await supabase.from("products").insert({
        title: cleanTitle,
        slug: slug,
        brand: brand.trim() || null,
        model_number: modelNumber.trim() || null,
        category: cleanCategory,
        subcategory: subcategory.trim() || null,
        image: cleanImage,
        gallery_images: galleryImages,
        short_description: shortDescription.trim() || null,
        description: description.trim() || null,
        features: linesToArray(features),
        specifications,
        variants: cleanVariants,
        // The first stage always creates an unpublished draft.
        product_status: "draft",
        is_active: false,
        // Existing products schema uses numeric price/stock columns.
        // These placeholders are replaced during Stage 2.
        price: 0,
        mrp: null,
        gst_rate: 18,
        stock: 0,
      });

      if (error) throw error;

      toast.success("Product saved as a draft. Complete pricing and stock from Product Management.");
      router.push("/admin/products?view=drafted");
      router.refresh();
    } catch (error: unknown) {
      console.error("PRODUCT SAVE ERROR - FULL DETAILS:", error);

      const details = error as {
        message?: string;
        code?: string;
        details?: string;
        hint?: string;
      };

      const exactMessage = [
        details.message,
        details.code ? `Code: ${details.code}` : "",
        details.details ? `Details: ${details.details}` : "",
        details.hint ? `Hint: ${details.hint}` : "",
      ]
        .filter(Boolean)
        .join(" | ");

      toast.error(
        exactMessage || String(error),
        { duration: 12000 }
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <main className="min-h-screen bg-black p-4 text-white sm:p-8">
      <div className="mx-auto max-w-4xl">
        <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-sm font-semibold uppercase tracking-wider text-yellow-400">
              Stage 1 of 2 · Product details
            </p>
            <h1 className="mt-2 text-3xl font-bold sm:text-4xl">Add New Product</h1>
            <p className="mt-2 text-sm text-gray-400">
              Save the product information first. Pricing, stock and publishing are completed later.
            </p>
          </div>
          <Link
            href="/admin/products"
            className="rounded-xl border border-gray-700 px-4 py-3 font-semibold hover:border-yellow-400"
          >
            ← Product Management
          </Link>
        </div>

        <form onSubmit={createDraft} className="space-y-6">
          <section className={sectionClass}>
            <h2 className="text-xl font-bold text-yellow-400">1. Main Information</h2>
            <div className="grid gap-5 md:grid-cols-2">
              <div className="md:col-span-2">
                <label className={labelClass}>Product Title *</label>
                <input
                  className={inputClass}
                  value={title}
                  onChange={(event) => setTitle(event.target.value)}
                  placeholder="e.g. 4MP IP Bullet Camera"
                  required
                />
              </div>

              <div>
                <label className={labelClass}>Brand Name</label>
                <select
                  className={inputClass}
                  value={brand}
                  onChange={(event) => setBrand(event.target.value)}
                >
                  <option value="">Select a saved brand</option>
                  {brands.map((item) => (
                    <option key={item} value={item}>{item}</option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={() => setShowAddBrand((current) => !current)}
                  className="mt-2 text-sm font-semibold text-yellow-400 hover:text-yellow-300"
                >
                  {showAddBrand ? "Cancel adding brand" : "+ Add and save a new brand"}
                </button>
                {showAddBrand && (
                  <div className="mt-3 flex flex-col gap-2 sm:flex-row">
                    <input
                      className={inputClass}
                      value={newBrand}
                      onChange={(event) => setNewBrand(event.target.value)}
                      placeholder="Enter brand name"
                    />
                    <button
                      type="button"
                      onClick={saveBrand}
                      disabled={savingBrand}
                      className="shrink-0 rounded-xl bg-yellow-400 px-4 py-3 font-bold text-black hover:bg-yellow-300 disabled:opacity-50"
                    >
                      {savingBrand ? "Saving..." : "Save Brand"}
                    </button>
                  </div>
                )}
              </div>

              <div>
                <label className={labelClass}>Model Number</label>
                <input
                  className={inputClass}
                  value={modelNumber}
                  onChange={(event) => setModelNumber(event.target.value)}
                  placeholder="Manufacturer model number"
                />
              </div>

              <div>
                <label className={labelClass}>Category *</label>
                <select
                  className={inputClass}
                  value={category}
                  onChange={(event) => setCategory(event.target.value)}
                  required
                >
                  <option value="">Select category</option>
                  {categories.map((item) => <option key={item} value={item}>{item}</option>)}
                </select>
              </div>

              <div>
                <label className={labelClass}>Subcategory</label>
                <input
                  className={inputClass}
                  value={subcategory}
                  onChange={(event) => setSubcategory(event.target.value)}
                  placeholder="e.g. IP Cameras, NVR, PoE Switch"
                />
              </div>
            </div>
          </section>

          <section className={sectionClass}>
            <h2 className="text-xl font-bold text-yellow-400">2. Product Images</h2>
            <div>
              <label className={labelClass}>Main Product Image *</label>
              <input
                className={inputClass}
                type="url"
                value={image}
                onChange={(event) => setImage(event.target.value)}
                onPaste={handleMainPaste}
                placeholder="Paste an image URL here"
                required
              />
              <div
                onDragOver={(event) => event.preventDefault()}
                onDrop={(event) => handleDrop(event, "main")}
                onPaste={(event) => {
                  const file = getPastedImageFile(event);
                  if (file) {
                    event.preventDefault();
                    void uploadMainImage(file);
                  }
                }}
                tabIndex={0}
                className="mt-3 rounded-xl border border-dashed border-gray-600 bg-gray-900/60 p-5 text-center text-sm text-gray-400 outline-none focus:border-yellow-400"
              >
                Drop an image here, or click here and press Ctrl+V after copying an image from a website.
                <div className="mt-2 text-xs text-gray-500">PNG, JPG, WEBP, GIF or AVIF · Maximum 10 MB</div>
                <label className="mt-3 inline-flex cursor-pointer rounded-lg border border-gray-600 px-4 py-2 font-semibold text-white hover:border-yellow-400">
                  {uploadingMainImage ? "Uploading..." : "Upload Main Image"}
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    disabled={uploadingMainImage}
                    onChange={(event) => {
                      void uploadMainImage(event.target.files?.[0]);
                      event.currentTarget.value = "";
                    }}
                  />
                </label>
              </div>
              {image && (
                <div className="mt-4">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={image} alt="Main product preview" className="h-40 w-40 rounded-xl border border-gray-700 bg-white object-contain p-2" />
                </div>
              )}
            </div>

            <div>
              <label className={labelClass}>Secondary Images</label>
              <div className="flex flex-col gap-2 sm:flex-row">
                <input
                  className={inputClass}
                  value={galleryImageInput}
                  onChange={(event) => setGalleryImageInput(event.target.value)}
                  onPaste={handleGalleryPaste}
                  placeholder="Paste a secondary image URL"
                />
                <button
                  type="button"
                  onClick={() => {
                    const url = galleryImageInput.trim();
                    if (!url) return;
                    setGalleryImages((current) => [...current, url]);
                    setGalleryImageInput("");
                  }}
                  className="shrink-0 rounded-xl border border-yellow-400 px-4 py-3 font-semibold text-yellow-400 hover:bg-yellow-400/10"
                >
                  Add URL
                </button>
              </div>
              <div
                onDragOver={(event) => event.preventDefault()}
                onDrop={(event) => handleDrop(event, "gallery")}
                onPaste={(event) => {
                  const file = getPastedImageFile(event);
                  if (file) {
                    event.preventDefault();
                    void uploadGalleryFiles([file]);
                  }
                }}
                tabIndex={0}
                className="mt-3 rounded-xl border border-dashed border-gray-600 bg-gray-900/60 p-4 text-center text-sm text-gray-400 outline-none focus:border-yellow-400"
              >
                Drop or paste copied images here, or upload multiple files.
                <label className="mt-3 inline-flex cursor-pointer rounded-lg border border-gray-600 px-4 py-2 font-semibold text-white hover:border-yellow-400">
                  {uploadingGalleryImages ? "Uploading..." : "Upload Secondary Images"}
                  <input
                    type="file"
                    accept="image/*"
                    multiple
                    className="hidden"
                    disabled={uploadingGalleryImages}
                    onChange={(event) => {
                      void uploadGalleryFiles(Array.from(event.target.files ?? []));
                      event.currentTarget.value = "";
                    }}
                  />
                </label>
              </div>
              {galleryImages.length > 0 && (
                <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
                  {galleryImages.map((url, index) => (
                    <div key={`${url}-${index}`} className="rounded-xl border border-gray-700 p-2">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={url} alt={`Secondary product image ${index + 1}`} className="h-28 w-full rounded-lg bg-white object-contain" />
                      <button
                        type="button"
                        onClick={() => setGalleryImages((current) => current.filter((_, i) => i !== index))}
                        className="mt-2 w-full text-xs font-semibold text-red-400 hover:text-red-300"
                      >
                        Remove image
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </section>

          <section className={sectionClass}>
            <h2 className="text-xl font-bold text-yellow-400">3. Description</h2>
            <div>
              <label className={labelClass}>Short Description</label>
              <textarea className={inputClass} rows={2} value={shortDescription} onChange={(event) => setShortDescription(event.target.value)} placeholder="A short summary shown in product cards" />
            </div>
            <div>
              <label className={labelClass}>Full Description</label>
              <textarea className={inputClass} rows={5} value={description} onChange={(event) => setDescription(event.target.value)} placeholder="Detailed product description, applications and benefits" />
            </div>
            <div>
              <label className={labelClass}>Features (one per line)</label>
              <textarea className={inputClass} rows={5} value={features} onChange={(event) => setFeatures(event.target.value)} placeholder={"4MP resolution\nNight vision\nWeather-resistant design"} />
            </div>
          </section>

          <section className={sectionClass}>
            <h2 className="text-xl font-bold text-yellow-400">4. Specifications</h2>
            <p className="text-sm text-gray-400">
              Enter one specification per line using <span className="font-semibold text-gray-200">Specification - Value</span> format.
            </p>
            <textarea
              className={inputClass}
              rows={8}
              value={specificationsText}
              onChange={(event) => setSpecificationsText(event.target.value)}
              placeholder={"Resolution - 720p\nLens - 3.6 mm\nNight Vision - 30 m\nIP Rating - IP67"}
            />
          </section>

          <section className={sectionClass}>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-xl font-bold text-yellow-400">5. Variants (Color / Size / Type)</h2>
              <button
                type="button"
                onClick={() => setVariants((current) => [...current, { name: "Color", value: "", colorHex: "", image: "", galleryImages: [] }])}
                className="rounded-lg border border-yellow-400 px-3 py-2 text-sm font-semibold text-yellow-400 hover:bg-yellow-400/10"
              >
                + Add Variant
              </button>
            </div>
            {variants.length === 0 && <p className="text-sm text-gray-400">No variants added.</p>}
            {variants.map((variant, index) => (
              <div key={index} className="space-y-4 rounded-xl border border-gray-700 p-4">
                <div className="flex items-center justify-between">
                  <h3 className="font-semibold">Variant {index + 1}</h3>
                  <button type="button" onClick={() => setVariants((current) => current.filter((_, i) => i !== index))} className="text-sm font-semibold text-red-400 hover:text-red-300">Remove Variant</button>
                </div>
                <div className="grid gap-4 md:grid-cols-2">
                  <div>
                    <label className={labelClass}>Variant Type</label>
                    <select className={inputClass} value={variant.name} onChange={(event) => updateVariant(index, "name", event.target.value)}>
                      <option>Color</option><option>Size</option><option>Type</option><option>Storage</option><option>Other</option>
                    </select>
                  </div>
                  <div>
                    <label className={labelClass}>Variant Value *</label>
                    <input className={inputClass} value={variant.value} onChange={(event) => updateVariant(index, "value", event.target.value)} placeholder="e.g. White, Black, 128GB" />
                  </div>
                  {variant.name.toLowerCase() === "color" && (
                    <div>
                      <label className={labelClass}>Swatch Color</label>
                      <div className="flex gap-3">
                        <input aria-label="Choose swatch color" type="color" value={/^#[0-9a-fA-F]{6}$/.test(variant.colorHex) ? variant.colorHex : "#ffffff"} onChange={(event) => updateVariant(index, "colorHex", event.target.value)} className="h-14 w-16 cursor-pointer rounded-lg border border-gray-700 bg-gray-900 p-1" />
                        <input className={inputClass} value={variant.colorHex} onChange={(event) => updateVariant(index, "colorHex", event.target.value)} placeholder="#ffffff" />
                      </div>
                    </div>
                  )}
                  <div className="md:col-span-2">
                    <label className={labelClass}>Variant Image URL (optional)</label>
                    <input className={inputClass} value={variant.image} onChange={(event) => updateVariant(index, "image", event.target.value)} placeholder="Paste image URL for this variant" />
                  </div>
                </div>
              </div>
            ))}
          </section>

          <div className="flex flex-wrap items-center justify-between gap-3 pb-8">
            <p className="max-w-xl text-sm text-gray-400">
              Saving creates a draft only. It will not appear in the customer store until pricing and stock are completed and it is published.
            </p>
            <button
              type="submit"
              disabled={saving || uploadingMainImage || uploadingGalleryImages}
              className="rounded-xl bg-yellow-400 px-8 py-4 font-bold text-black transition hover:bg-yellow-300 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {saving ? "Saving Draft..." : "Save Product Draft"}
            </button>
          </div>
        </form>
      </div>
    </main>
  );
}
