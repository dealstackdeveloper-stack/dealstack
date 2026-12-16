"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import toast from "react-hot-toast";

type Variant = {
  name: string;
  value: string;
  colorHex: string;
  image: string;
  galleryImages: string;
};

type ProductStatus = "draft" | "active";

type ProductRow = {
  id: string | number;
  title?: string | null;
  brand?: string | null;
  model_number?: string | null;
  category?: string | null;
  subcategory?: string | null;
  slug?: string | null;
  image?: string | null;
  gallery_images?: unknown;
  short_description?: string | null;
  description?: string | null;
  features?: unknown;
  specifications?: unknown;
  variants?: unknown;
  price?: number | string | null;
  mrp?: number | string | null;
  gst_rate?: number | string | null;
  stock?: number | string | null;
  warranty?: string | null;
  package_contents?: unknown;
  datasheet_url?: string | null;
  delivery_information?: string | null;
  return_policy?: string | null;
  is_active?: boolean | null;
  product_status?: ProductStatus | null;
};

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

function toLines(value: unknown): string {
  if (Array.isArray(value)) {
    return value
      .map((item) => (typeof item === "string" ? item : ""))
      .filter(Boolean)
      .join("\n");
  }
  return "";
}

function specificationsToText(value: unknown): string {
  if (!value || typeof value !== "object") return "";
  if (Array.isArray(value)) {
    return value
      .map((item: any) => {
        const name = String(item?.name ?? "").trim();
        const specificationValue = String(item?.value ?? "").trim();
        return name && specificationValue ? `${name} - ${specificationValue}` : "";
      })
      .filter(Boolean)
      .join("\n");
  }
  return Object.entries(value as Record<string, unknown>)
    .map(([name, specificationValue]) => `${name} - ${String(specificationValue ?? "")}`)
    .join("\n");
}

function parseSpecifications(value: string): {
  specifications: Record<string, string>;
  invalidLines: string[];
} {
  const specifications: Record<string, string> = {};
  const invalidLines: string[] = [];

  for (const line of value.split(/\r?\n/).map((item) => item.trim()).filter(Boolean)) {
    const separator = [" - ", " – ", " — ", ": "].find((item) => line.includes(item));
    if (!separator) {
      invalidLines.push(line);
      continue;
    }
    const index = line.indexOf(separator);
    const name = line.slice(0, index).trim();
    const specificationValue = line.slice(index + separator.length).trim();
    if (!name || !specificationValue) invalidLines.push(line);
    else specifications[name] = specificationValue;
  }

  return { specifications, invalidLines };
}

function toVariants(value: unknown): Variant[] {
  if (!Array.isArray(value)) return [];
  return value.map((item: any) => ({
    name: String(item?.name ?? "Color"),
    value: String(item?.value ?? ""),
    colorHex: String(item?.color_hex ?? item?.colorHex ?? ""),
    image: String(item?.image ?? ""),
    galleryImages: toLines(item?.gallery_images ?? item?.galleryImages),
  }));
}

export default function EditProductPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const id = Array.isArray(params?.id) ? params.id[0] : params?.id;

  const [title, setTitle] = useState("");
  const [brand, setBrand] = useState("");
  const [brands, setBrands] = useState<string[]>([]);
  const [showAddBrand, setShowAddBrand] = useState(false);
  const [newBrand, setNewBrand] = useState("");
  const [savingBrand, setSavingBrand] = useState(false);
  const [modelNumber, setModelNumber] = useState("");
  const [category, setCategory] = useState("Surveillance Systems");
  const [subcategory, setSubcategory] = useState("");
  const [slug, setSlug] = useState("");

  const [image, setImage] = useState("");
  const [galleryImages, setGalleryImages] = useState("");
  const [shortDescription, setShortDescription] = useState("");
  const [description, setDescription] = useState("");
  const [features, setFeatures] = useState("");
  const [specificationsText, setSpecificationsText] = useState("");
  const [variants, setVariants] = useState<Variant[]>([]);

  const [price, setPrice] = useState("");
  const [mrp, setMrp] = useState("");
  const [gstRate, setGstRate] = useState("18");
  const [stock, setStock] = useState("0");
  const [warranty, setWarranty] = useState("");
  const [packageContents, setPackageContents] = useState("");
  const [datasheetUrl, setDatasheetUrl] = useState("");
  const [deliveryInformation, setDeliveryInformation] = useState("");
  const [returnPolicy, setReturnPolicy] = useState("");

  const [productStatus, setProductStatus] = useState<ProductStatus>("draft");
  const [loading, setLoading] = useState(true);
  const [savingAction, setSavingAction] = useState<"draft" | "active" | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function fetchProduct() {
      if (!id) return;
      setLoading(true);
      try {
        const { data, error } = await supabase
          .from("products")
          .select("*")
          .eq("id", id)
          .single();

        if (cancelled) return;
        if (error || !data) throw error || new Error("Product not found.");

        const product = data as ProductRow;
        setTitle(String(product.title ?? ""));
        setBrand(String(product.brand ?? ""));
        setModelNumber(String(product.model_number ?? ""));
        setCategory(String(product.category ?? "Surveillance Systems"));
        setSubcategory(String(product.subcategory ?? ""));
        setSlug(String(product.slug ?? ""));
        setImage(String(product.image ?? ""));
        setGalleryImages(toLines(product.gallery_images));
        setShortDescription(String(product.short_description ?? ""));
        setDescription(String(product.description ?? ""));
        setFeatures(toLines(product.features));
        setSpecificationsText(specificationsToText(product.specifications));
        setVariants(toVariants(product.variants));
        setPrice(product.price == null || Number(product.price) === 0 ? "" : String(product.price));
        setMrp(product.mrp == null ? "" : String(product.mrp));
        setGstRate(product.gst_rate == null ? "18" : String(product.gst_rate));
        setStock(String(product.stock ?? "0"));
        setWarranty(String(product.warranty ?? ""));
        setPackageContents(toLines(product.package_contents));
        setDatasheetUrl(String(product.datasheet_url ?? ""));
        setDeliveryInformation(String(product.delivery_information ?? ""));
        setReturnPolicy(String(product.return_policy ?? ""));
        setProductStatus(product.product_status === "draft" ? "draft" : "active");
      } catch (error) {
        console.error("Failed to load product:", error);
        toast.error(error instanceof Error ? error.message : "Failed to load product.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    void fetchProduct();
    return () => {
      cancelled = true;
    };
  }, [id]);

  useEffect(() => {
    let cancelled = false;
    async function loadBrands() {
      const [savedBrandsResult, existingProductsResult] = await Promise.all([
        supabase.from("product_brands").select("brand_name").order("brand_name"),
        supabase.from("products").select("brand"),
      ]);
      if (cancelled) return;
      const saved = (savedBrandsResult.data ?? []).map((row: any) => String(row.brand_name ?? "")).filter(Boolean);
      const existing = (existingProductsResult.data ?? []).map((row: any) => String(row.brand ?? "").trim()).filter(Boolean);
      setBrands(Array.from(new Set([...saved, ...existing])).sort((a, b) => a.localeCompare(b)));
    }
    void loadBrands();
    return () => {
      cancelled = true;
    };
  }, []);

  function updateVariant(index: number, field: keyof Variant, value: string) {
    setVariants((current) =>
      current.map((variant, i) => i === index ? { ...variant, [field]: value } : variant)
    );
  }

  function linesToArray(value: string): string[] {
    return value.split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
  }

  async function saveBrand() {
    const cleanBrand = newBrand.trim();
    if (!cleanBrand) return toast.error("Enter a brand name first.");
    setSavingBrand(true);
    try {
      const { error } = await supabase.from("product_brands").upsert(
        { brand_name: cleanBrand },
        { onConflict: "brand_name" }
      );
      if (error) throw error;
      setBrands((current) => Array.from(new Set([...current, cleanBrand])).sort((a, b) => a.localeCompare(b)));
      setBrand(cleanBrand);
      setNewBrand("");
      setShowAddBrand(false);
      toast.success("Brand saved.");
    } catch (error) {
      console.error("Brand save error:", error);
      toast.error(error instanceof Error ? error.message : "Could not save brand.");
    } finally {
      setSavingBrand(false);
    }
  }

  async function saveProduct(targetStatus: ProductStatus) {
    if (!id || savingAction) return;

    const numericPrice = price.trim() ? Number(price) : 0;
    const numericMrp = mrp.trim() ? Number(mrp) : null;
    const numericGst = gstRate.trim() ? Number(gstRate) : 18;
    const numericStock = stock.trim() ? Number(stock) : 0;

    if (!title.trim() || !category.trim() || !image.trim()) {
      toast.error("Product title, category and main image are required.");
      return;
    }

    if (!Number.isFinite(numericPrice) || numericPrice < 0) {
      toast.error("Enter a valid non-negative selling price.");
      return;
    }
    if (numericMrp !== null && (!Number.isFinite(numericMrp) || numericMrp < 0)) {
      toast.error("Enter a valid non-negative MRP.");
      return;
    }
    if (!Number.isFinite(numericGst) || numericGst < 0 || numericGst > 100) {
      toast.error("GST rate must be between 0 and 100.");
      return;
    }
    if (!Number.isInteger(numericStock) || numericStock < 0) {
      toast.error("Stock must be a non-negative whole number.");
      return;
    }

    if (targetStatus === "active") {
      if (numericPrice <= 0) {
        toast.error("Enter a selling price greater than zero before publishing.");
        return;
      }
      if (numericMrp !== null && numericMrp < numericPrice) {
        toast.error("MRP must be greater than or equal to the selling price.");
        return;
      }
    }

    const { specifications, invalidLines } = parseSpecifications(specificationsText);
    if (invalidLines.length) {
      toast.error(`Check specification lines: ${invalidLines.slice(0, 2).join(", ")}`);
      return;
    }

    const cleanVariants = variants
      .filter((variant) => variant.name.trim() && variant.value.trim())
      .map((variant) => ({
        name: variant.name.trim(),
        value: variant.value.trim(),
        color_hex: variant.name.trim().toLowerCase() === "color" ? variant.colorHex.trim() || null : null,
        image: variant.image.trim() || null,
        gallery_images: linesToArray(variant.galleryImages),
      }));

    setSavingAction(targetStatus);
    try {
      if (brand.trim()) {
        const { error: brandError } = await supabase.from("product_brands").upsert(
          { brand_name: brand.trim() },
          { onConflict: "brand_name" }
        );
        if (brandError) throw brandError;
      }

      const { error } = await supabase
        .from("products")
        .update({
          title: title.trim(),
          brand: brand.trim() || null,
          model_number: modelNumber.trim() || null,
          category: category.trim(),
          subcategory: subcategory.trim() || null,
          image: image.trim(),
          gallery_images: linesToArray(galleryImages),
          short_description: shortDescription.trim() || null,
          description: description.trim() || null,
          features: linesToArray(features),
          specifications,
          variants: cleanVariants,
          price: numericPrice,
          mrp: numericMrp,
          gst_rate: numericGst,
          stock: numericStock,
          warranty: warranty.trim() || null,
          package_contents: linesToArray(packageContents),
          datasheet_url: datasheetUrl.trim() || null,
          delivery_information: deliveryInformation.trim() || null,
          return_policy: returnPolicy.trim() || null,
          // Keep the product URL stable when the title is edited.
          slug: slug || title.trim().toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, ""),
          product_status: targetStatus,
          is_active: targetStatus === "active",
        })
        .eq("id", id);

      if (error) throw error;

      setProductStatus(targetStatus);
      toast.success(targetStatus === "active" ? "Product published successfully." : "Product saved as a draft.");
      router.push(`/admin/products?view=${targetStatus === "draft" ? "drafted" : "active"}`);
      router.refresh();
    } catch (error) {
      console.error("Product update error:", error);
      toast.error(error instanceof Error ? error.message : "Could not update product.");
    } finally {
      setSavingAction(null);
    }
  }

  if (loading) {
    return <main className="min-h-screen bg-black p-8 text-white">Loading product...</main>;
  }

  return (
    <main className="min-h-screen bg-black p-4 text-white sm:p-8">
      <div className="mx-auto max-w-5xl">
        <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-sm font-semibold uppercase tracking-wider text-yellow-400">
              Stage 2 · Pricing, stock and completion
            </p>
            <h1 className="mt-2 text-3xl font-bold sm:text-4xl">{productStatus === "draft" ? "Complete Product Setup" : "Edit Product"}</h1>
            <p className="mt-2 text-sm text-gray-400">{title}</p>
          </div>
          <Link href={`/admin/products?view=${productStatus === "draft" ? "drafted" : "active"}`} className="rounded-xl border border-gray-700 px-4 py-3 font-semibold hover:border-yellow-400">
            ← Back to Products
          </Link>
        </div>

        <form onSubmit={(event) => { event.preventDefault(); void saveProduct("active"); }} className="space-y-6">
          <section className={sectionClass}>
            <h2 className="text-xl font-bold text-yellow-400">1. Main Product Information</h2>
            <div className="grid gap-5 md:grid-cols-2">
              <div className="md:col-span-2">
                <label className={labelClass}>Product Title *</label>
                <input className={inputClass} value={title} onChange={(event) => setTitle(event.target.value)} required />
              </div>
              <div>
                <label className={labelClass}>Brand Name</label>
                <select className={inputClass} value={brand} onChange={(event) => setBrand(event.target.value)}>
                  <option value="">Select a saved brand</option>
                  {brands.map((item) => <option key={item} value={item}>{item}</option>)}
                </select>
                <button type="button" onClick={() => setShowAddBrand((current) => !current)} className="mt-2 text-sm font-semibold text-yellow-400 hover:text-yellow-300">+ Add and save a new brand</button>
                {showAddBrand && (
                  <div className="mt-2 flex flex-col gap-2 sm:flex-row">
                    <input className={inputClass} value={newBrand} onChange={(event) => setNewBrand(event.target.value)} placeholder="New brand name" />
                    <button type="button" disabled={savingBrand} onClick={saveBrand} className="rounded-xl bg-yellow-400 px-4 py-3 font-bold text-black disabled:opacity-50">{savingBrand ? "Saving..." : "Save Brand"}</button>
                  </div>
                )}
              </div>
              <div><label className={labelClass}>Model Number</label><input className={inputClass} value={modelNumber} onChange={(event) => setModelNumber(event.target.value)} /></div>
              <div>
                <label className={labelClass}>Category *</label>
                <select className={inputClass} value={category} onChange={(event) => setCategory(event.target.value)} required>
                  {categories.map((item) => <option key={item} value={item}>{item}</option>)}
                </select>
              </div>
              <div><label className={labelClass}>Subcategory</label><input className={inputClass} value={subcategory} onChange={(event) => setSubcategory(event.target.value)} /></div>
              <div className="md:col-span-2"><label className={labelClass}>Main Image URL</label><input className={inputClass} value={image} onChange={(event) => setImage(event.target.value)} required />{image && <div className="mt-3">{/* eslint-disable-next-line @next/next/no-img-element */}<img src={image} alt="Main product preview" className="h-32 w-32 rounded-lg border border-gray-700 bg-white object-contain" /></div>}</div>
              <div className="md:col-span-2"><label className={labelClass}>Secondary Image URLs (one per line)</label><textarea className={inputClass} rows={3} value={galleryImages} onChange={(event) => setGalleryImages(event.target.value)} /></div>
              <div><label className={labelClass}>Short Description</label><textarea className={inputClass} rows={2} value={shortDescription} onChange={(event) => setShortDescription(event.target.value)} /></div>
              <div><label className={labelClass}>Full Description</label><textarea className={inputClass} rows={4} value={description} onChange={(event) => setDescription(event.target.value)} /></div>
              <div><label className={labelClass}>Features (one per line)</label><textarea className={inputClass} rows={4} value={features} onChange={(event) => setFeatures(event.target.value)} /></div>
              <div><label className={labelClass}>Specifications (one per line: Specification - Value)</label><textarea className={inputClass} rows={5} value={specificationsText} onChange={(event) => setSpecificationsText(event.target.value)} placeholder={"Resolution - 720p\nLens - 3.6 mm"} /></div>
            </div>
          </section>

          <section className={sectionClass}>
            <h2 className="text-xl font-bold text-yellow-400">2. Variants (Color / Size / Type)</h2>
            <button type="button" onClick={() => setVariants((current) => [...current, { name: "Color", value: "", colorHex: "", image: "", galleryImages: "" }])} className="rounded-lg border border-yellow-400 px-3 py-2 text-sm font-semibold text-yellow-400 hover:bg-yellow-400/10">+ Add Variant</button>
            {variants.map((variant, index) => (
              <div key={index} className="space-y-3 rounded-xl border border-gray-700 p-4">
                <div className="flex items-center justify-between"><h3 className="font-semibold">Variant {index + 1}</h3><button type="button" onClick={() => setVariants((current) => current.filter((_, i) => i !== index))} className="text-sm text-red-400">Remove</button></div>
                <div className="grid gap-4 md:grid-cols-2">
                  <div><label className={labelClass}>Variant Type</label><select className={inputClass} value={variant.name} onChange={(event) => updateVariant(index, "name", event.target.value)}><option>Color</option><option>Size</option><option>Type</option><option>Storage</option><option>Other</option></select></div>
                  <div><label className={labelClass}>Variant Value</label><input className={inputClass} value={variant.value} onChange={(event) => updateVariant(index, "value", event.target.value)} /></div>
                  {variant.name.toLowerCase() === "color" && <div><label className={labelClass}>Swatch Color</label><div className="flex gap-3"><input type="color" value={/^#[0-9a-fA-F]{6}$/.test(variant.colorHex) ? variant.colorHex : "#ffffff"} onChange={(event) => updateVariant(index, "colorHex", event.target.value)} className="h-14 w-16 rounded-lg border border-gray-700 bg-gray-900 p-1" /><input className={inputClass} value={variant.colorHex} onChange={(event) => updateVariant(index, "colorHex", event.target.value)} placeholder="#ffffff" /></div></div>}
                  <div><label className={labelClass}>Variant Image URL</label><input className={inputClass} value={variant.image} onChange={(event) => updateVariant(index, "image", event.target.value)} /></div>
                  <div className="md:col-span-2"><label className={labelClass}>Variant Gallery URLs (one per line)</label><textarea className={inputClass} rows={2} value={variant.galleryImages} onChange={(event) => updateVariant(index, "galleryImages", event.target.value)} /></div>
                </div>
              </div>
            ))}
          </section>

          <section className={sectionClass}>
            <h2 className="text-xl font-bold text-yellow-400">3. Pricing</h2>
            <div className="grid gap-5 md:grid-cols-3">
              <div><label className={labelClass}>Selling Price (₹) *</label><input className={inputClass} type="number" min="0.01" step="0.01" value={price} onChange={(event) => setPrice(event.target.value)} placeholder="Enter selling price" /></div>
              <div><label className={labelClass}>MRP (₹)</label><input className={inputClass} type="number" min="0" step="0.01" value={mrp} onChange={(event) => setMrp(event.target.value)} /></div>
              <div><label className={labelClass}>GST Rate (%)</label><input className={inputClass} type="number" min="0" max="100" step="0.01" value={gstRate} onChange={(event) => setGstRate(event.target.value)} /></div>
            </div>
          </section>

          <section className={sectionClass}>
            <h2 className="text-xl font-bold text-yellow-400">4. Stock</h2>
            <div className="max-w-sm"><label className={labelClass}>Available Stock Quantity *</label><input className={inputClass} type="number" min="0" step="1" value={stock} onChange={(event) => setStock(event.target.value)} /></div>
          </section>

          <section className={sectionClass}>
            <h2 className="text-xl font-bold text-yellow-400">5. Additional Information</h2>
            <div><label className={labelClass}>Warranty</label><input className={inputClass} value={warranty} onChange={(event) => setWarranty(event.target.value)} placeholder="e.g. 2 Years" /></div>
            <div><label className={labelClass}>Package Contents (one per line)</label><textarea className={inputClass} rows={3} value={packageContents} onChange={(event) => setPackageContents(event.target.value)} /></div>
            <div><label className={labelClass}>Datasheet URL</label><input className={inputClass} value={datasheetUrl} onChange={(event) => setDatasheetUrl(event.target.value)} placeholder="https://..." /></div>
            <div><label className={labelClass}>Delivery Information</label><textarea className={inputClass} rows={3} value={deliveryInformation} onChange={(event) => setDeliveryInformation(event.target.value)} /></div>
            <div><label className={labelClass}>Return Policy</label><textarea className={inputClass} rows={3} value={returnPolicy} onChange={(event) => setReturnPolicy(event.target.value)} /></div>
          </section>

          <div className="flex flex-wrap gap-3 pb-8">
            <button type="button" onClick={() => void saveProduct("draft")} disabled={Boolean(savingAction)} className="rounded-xl border border-gray-600 px-6 py-4 font-semibold hover:border-yellow-400 disabled:opacity-50">
              {savingAction === "draft" ? "Saving Draft..." : "Save as Draft"}
            </button>
            <button type="submit" disabled={Boolean(savingAction)} className="rounded-xl bg-yellow-400 px-8 py-4 font-bold text-black transition hover:bg-yellow-300 disabled:cursor-not-allowed disabled:opacity-60">
              {savingAction === "active" ? "Publishing..." : productStatus === "active" ? "Save Changes" : "Publish Product"}
            </button>
            <Link href="/admin/products" className="rounded-xl border border-gray-700 px-6 py-4 font-semibold hover:border-yellow-400">Cancel</Link>
          </div>
        </form>
      </div>
    </main>
  );
}
