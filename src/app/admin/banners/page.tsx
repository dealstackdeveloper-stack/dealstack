"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import ProtectedRoute from "@/components/ProtectedRoute";

type BannerFeatureTile = {
  title: string;
  subtitle?: string;
  link_url?: string;
  background_color?: string;
};

type Banner = {
  id: number;
  title: string;
  subtitle: string | null;
  image_url: string;
  button_text: string | null;
  link_url: string | null;
  background_color: string | null;
  sort_order: number;
  is_active: boolean;
  feature_tiles: BannerFeatureTile[] | null;
  title_font_family: string | null;
  panel_color: string | null;
  panel_opacity: number | null;
};

type Draft = Omit<Banner, "id" | "feature_tiles"> & {
  feature_tiles: BannerFeatureTile[];
};

const starterTiles: BannerFeatureTile[] = [
  {
    title: "CCTV",
    subtitle: "Security",
    link_url: "/products?category=Surveillance%20Systems",
    background_color: "#82878f",
  },
  {
    title: "LAN",
    subtitle: "Network",
    link_url: "/products?category=Networking%20Switches%20%26%20Routers",
    background_color: "#82878f",
  },
  {
    title: "Tech",
    subtitle: "Technology",
    link_url: "/products?category=Gadget%20%26%20Accessories",
    background_color: "#82878f",
  },
];

const empty: Draft = {
  title: "",
  subtitle: "",
  image_url: "",
  button_text: "Shop Products",
  link_url: "/products",
  background_color: "#101827",
  sort_order: 0,
  is_active: true,
  feature_tiles: starterTiles.map((tile) => ({ ...tile })),
  title_font_family: "Inter, Arial, sans-serif",
  panel_color: "#82878f",
  panel_opacity: 0.24,
};

export default function AdminBannersPage() {
  const [banners, setBanners] = useState<Banner[]>([]);
  const [draft, setDraft] = useState<Draft>(empty);
  const [editing, setEditing] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from("homepage_banners")
      .select("*")
      .order("sort_order", { ascending: true });

    if (error) {
      setMessage(`Could not load banners: ${error.message}`);
    } else {
      setBanners((data ?? []) as Banner[]);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  function edit(banner: Banner) {
    setEditing(banner.id);
    setDraft({
      title: banner.title,
      subtitle: banner.subtitle ?? "",
      image_url: banner.image_url ?? "",
      button_text: banner.button_text ?? "Shop Products",
      link_url: banner.link_url ?? "/products",
      background_color: banner.background_color ?? "#101827",
      sort_order: banner.sort_order ?? 0,
      is_active: banner.is_active,
      title_font_family: banner.title_font_family || "Inter, Arial, sans-serif",
      panel_color: banner.panel_color || "#82878f",
      panel_opacity: banner.panel_opacity ?? 0.24,
      feature_tiles: Array.isArray(banner.feature_tiles)
        ? banner.feature_tiles.slice(0, 3).map((tile) => ({
            ...tile,
            background_color: tile.background_color || "#82878f",
          }))
        : [],
    });
    setMessage("");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function reset() {
    setEditing(null);
    setDraft({
      ...empty,
      feature_tiles: starterTiles.map((tile) => ({ ...tile })),
      title_font_family: "Inter, Arial, sans-serif",
      panel_color: "#82878f",
      panel_opacity: 0.24,
    });
    setMessage("");
  }

  function updateTile(
    index: number,
    field: keyof BannerFeatureTile,
    value: string
  ) {
    setDraft((current) => ({
      ...current,
      feature_tiles: (current.feature_tiles ?? []).map((tile, tileIndex) =>
        tileIndex === index ? { ...tile, [field]: value } : tile
      ),
    }));
  }

  function addTile() {
    if ((draft.feature_tiles ?? []).length >= 3) return;
    setDraft((current) => ({
      ...current,
      feature_tiles: [
        ...(current.feature_tiles ?? []),
        { title: "", subtitle: "", link_url: "/products", background_color: "#82878f" },
      ],
    }));
  }

  function removeTile(index: number) {
    setDraft((current) => ({
      ...current,
      feature_tiles: (current.feature_tiles ?? []).filter(
        (_, tileIndex) => tileIndex !== index
      ),
    }));
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setMessage("");

    const featureTiles = (draft.feature_tiles ?? [])
      .map((tile) => ({
        title: (tile.title ?? "").trim(),
        subtitle: (tile.subtitle ?? "").trim(),
        link_url: (tile.link_url ?? "").trim() || "/products",
        background_color: tile.background_color || "#82878f",
      }))
      .filter((tile) => tile.title.length > 0);

    const payload = {
      ...draft,
      subtitle: draft.subtitle?.trim() || null,
      image_url: draft.image_url.trim(),
      button_text: draft.button_text?.trim() || "Shop Products",
      link_url: draft.link_url?.trim() || "/products",
      background_color: draft.background_color || "#101827",
      feature_tiles: featureTiles.slice(0, 3),
      title_font_family: draft.title_font_family || "Inter, Arial, sans-serif",
      panel_color: draft.panel_color || "#82878f",
      panel_opacity: Number(draft.panel_opacity ?? 0.24),
    };

    const result =
      editing === null
        ? await supabase.from("homepage_banners").insert(payload)
        : await supabase
            .from("homepage_banners")
            .update(payload)
            .eq("id", editing);

    setSaving(false);

    if (result.error) {
      setMessage(`Save failed: ${result.error.message}`);
      return;
    }

    setMessage(editing === null ? "Banner created." : "Banner updated.");
    reset();
    await load();
  }

  async function toggle(banner: Banner) {
    const { error } = await supabase
      .from("homepage_banners")
      .update({ is_active: !banner.is_active })
      .eq("id", banner.id);

    if (error) setMessage(`Update failed: ${error.message}`);
    else await load();
  }

  async function remove(banner: Banner) {
    if (!window.confirm(`Delete banner “${banner.title}”?`)) return;

    const { error } = await supabase
      .from("homepage_banners")
      .delete()
      .eq("id", banner.id);

    if (error) {
      setMessage(`Delete failed: ${error.message}`);
    } else {
      setMessage("Banner deleted.");
      await load();
    }
  }

  return (
    <ProtectedRoute>
      <main className="min-h-screen bg-[#090d16] px-4 py-8 text-white sm:px-8">
        <div className="mx-auto max-w-6xl">
          <header className="mb-8 flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="text-xs font-bold uppercase tracking-[.22em] text-slate-400">
                Dealstack · Storefront
              </p>
              <h1 className="mt-2 text-3xl font-bold tracking-tight sm:text-4xl">
                Homepage banners
              </h1>
              <p className="mt-2 text-slate-400">
                Manage banner artwork, text, links and the product tiles in the right panel.
              </p>
            </div>
            <Link
              href="/admin"
              className="rounded-xl border border-white/15 bg-white/5 px-4 py-2.5 text-sm font-semibold transition hover:bg-white/10"
            >
              ← Dashboard
            </Link>
          </header>

          <form
            onSubmit={submit}
            className="mb-10 grid gap-5 rounded-3xl border border-white/10 bg-[#121a29] p-5 shadow-xl sm:grid-cols-2 sm:p-7"
          >
            <h2 className="text-xl font-bold sm:col-span-2">
              {editing === null ? "Create banner" : `Edit banner #${editing}`}
            </h2>

            <label className="grid gap-2 text-sm font-medium">
              Banner title
              <input
                required
                value={draft.title}
                onChange={(event) =>
                  setDraft({ ...draft, title: event.target.value })
                }
                className="rounded-xl border border-white/10 bg-[#080d16] px-3 py-3 outline-none focus:border-slate-400"
              />
            </label>

            <label className="grid gap-2 text-sm font-medium">
              Subtitle
              <textarea
                rows={2}
                value={draft.subtitle ?? ""}
                onChange={(event) =>
                  setDraft({ ...draft, subtitle: event.target.value })
                }
                className="rounded-xl border border-white/10 bg-[#080d16] px-3 py-3 outline-none focus:border-slate-400"
              />
            </label>

            <label className="grid gap-2 text-sm font-medium">
              Banner title font
              <select
                value={draft.title_font_family || "Inter, Arial, sans-serif"}
                onChange={(event) => setDraft({ ...draft, title_font_family: event.target.value })}
                className="rounded-xl border border-white/10 bg-[#080d16] px-3 py-3 outline-none focus:border-slate-400"
              >
                <option value="Inter, Arial, sans-serif">Inter · Modern</option>
                <option value="Arial, Helvetica, sans-serif">Arial · Clean</option>
                <option value="Georgia, serif">Georgia · Editorial</option>
                <option value="'Trebuchet MS', sans-serif">Trebuchet · Contemporary</option>
                <option value="'Times New Roman', serif">Times New Roman · Classic</option>
              </select>
            </label>

            <label className="grid gap-2 text-sm font-medium">
              Right glass panel colour
              <div className="flex items-center gap-3">
                <input type="color" value={draft.panel_color || "#82878f"}
                  onChange={(event) => setDraft({ ...draft, panel_color: event.target.value })}
                  className="h-12 w-16 cursor-pointer rounded-xl border border-white/10 bg-[#080d16] p-1" />
                <span className="font-mono text-xs text-slate-400">{(draft.panel_color || "#82878f").toUpperCase()}</span>
              </div>
            </label>

            <label className="grid gap-2 text-sm font-medium sm:col-span-2">
              Glass panel transparency · {Math.round((draft.panel_opacity ?? 0.24) * 100)}%
              <input type="range" min="0.08" max="0.65" step="0.01"
                value={draft.panel_opacity ?? 0.24}
                onChange={(event) => setDraft({ ...draft, panel_opacity: Number(event.target.value) })}
                className="w-full accent-slate-200" />
              <span className="text-xs text-slate-400">Default: #82878f at 24% opacity.</span>
            </label>

            <label className="grid gap-2 text-sm font-medium sm:col-span-2">
              Banner image URL
              <input
                type="url"
                placeholder="https://your-image-host/banner.jpg"
                value={draft.image_url}
                onChange={(event) =>
                  setDraft({ ...draft, image_url: event.target.value })
                }
                className="rounded-xl border border-white/10 bg-[#080d16] px-3 py-3 outline-none focus:border-slate-400"
              />
              <span className="text-xs text-slate-400">
                Use your externally hosted banner artwork. Recommended image size: 1920 × 650 px.
              </span>
            </label>

            {draft.image_url.trim() ? (
              <div className="overflow-hidden rounded-xl border border-white/10 bg-black/30 sm:col-span-2">
                <div className="aspect-[1920/650] w-full overflow-hidden">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={draft.image_url}
                    alt="Banner artwork preview"
                    className="h-full w-full object-cover"
                    onError={(event) => {
                      event.currentTarget.style.opacity = "0.25";
                    }}
                  />
                </div>
              </div>
            ) : null}

            <label className="grid gap-2 text-sm font-medium">
              Main button text
              <input
                value={draft.button_text ?? ""}
                onChange={(event) =>
                  setDraft({ ...draft, button_text: event.target.value })
                }
                className="rounded-xl border border-white/10 bg-[#080d16] px-3 py-3 outline-none focus:border-slate-400"
              />
            </label>

            <label className="grid gap-2 text-sm font-medium">
              Custom button destination URL
              <input
                value={draft.link_url ?? ""}
                onChange={(event) =>
                  setDraft({ ...draft, link_url: event.target.value })
                }
                placeholder="/products or https://..."
                className="rounded-xl border border-white/10 bg-[#080d16] px-3 py-3 outline-none focus:border-slate-400"
              />
            </label>

            <label className="grid gap-2 text-sm font-medium">
              Fallback background color
              <input
                type="color"
                value={draft.background_color ?? "#101827"}
                onChange={(event) =>
                  setDraft({ ...draft, background_color: event.target.value })
                }
                className="h-12 w-full cursor-pointer rounded-xl border border-white/10 bg-[#080d16] p-1"
              />
            </label>

            <label className="grid gap-2 text-sm font-medium">
              Display order (lower appears first)
              <input
                type="number"
                value={draft.sort_order}
                onChange={(event) =>
                  setDraft({
                    ...draft,
                    sort_order: Number(event.target.value),
                  })
                }
                className="rounded-xl border border-white/10 bg-[#080d16] px-3 py-3 outline-none focus:border-slate-400"
              />
            </label>

            {/* Editable right-panel product tiles */}
            <div className="grid gap-4 sm:col-span-2">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="text-lg font-bold">Right panel product boxes</h3>
                  <p className="mt-1 text-xs text-slate-400">
                    Add, edit or remove boxes. Each box can link to a product or category page.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={addTile}
                  disabled={(draft.feature_tiles ?? []).length >= 3}
                  className="rounded-lg border border-white/20 bg-white/5 px-4 py-2 text-sm font-semibold hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  {(draft.feature_tiles ?? []).length >= 3 ? "Maximum 3 boxes" : "+ Add box"}
                </button>
              </div>

              {(draft.feature_tiles ?? []).length === 0 ? (
                <div className="rounded-xl border border-dashed border-white/15 p-5 text-sm text-slate-400">
                  No product boxes. Use “Add box” to create one.
                </div>
              ) : (
                <div className="grid gap-3 md:grid-cols-2">
                  {(draft.feature_tiles ?? []).map((tile, index) => (
                    <div
                      key={index}
                      className="grid gap-3 rounded-2xl border border-white/10 bg-[#0b1220] p-4"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-bold text-slate-300">
                          Box {index + 1}
                        </span>
                        <button
                          type="button"
                          onClick={() => removeTile(index)}
                          className="rounded-lg border border-red-400/25 px-3 py-1.5 text-xs font-semibold text-red-300 hover:bg-red-500/10"
                        >
                          Remove
                        </button>
                      </div>

                      <label className="grid gap-1.5 text-xs font-medium text-slate-300">
                        Box title
                        <input
                          value={tile.title}
                          onChange={(event) =>
                            updateTile(index, "title", event.target.value)
                          }
                          placeholder="e.g. CCTV"
                          className="rounded-lg border border-white/10 bg-[#080d16] px-3 py-2.5 text-sm text-white outline-none focus:border-slate-400"
                        />
                      </label>

                      <label className="grid gap-1.5 text-xs font-medium text-slate-300">
                        Short description
                        <input
                          value={tile.subtitle ?? ""}
                          onChange={(event) =>
                            updateTile(index, "subtitle", event.target.value)
                          }
                          placeholder="e.g. Security cameras"
                          className="rounded-lg border border-white/10 bg-[#080d16] px-3 py-2.5 text-sm text-white outline-none focus:border-slate-400"
                        />
                      </label>

                      <label className="grid gap-1.5 text-xs font-medium text-slate-300">
                        Product / category URL
                        <input
                          value={tile.link_url ?? ""}
                          onChange={(event) =>
                            updateTile(index, "link_url", event.target.value)
                          }
                          placeholder="/products or /products/your-slug"
                          className="rounded-lg border border-white/10 bg-[#080d16] px-3 py-2.5 text-sm text-white outline-none focus:border-slate-400"
                        />
                      </label>

                      <label className="grid gap-2 text-xs font-medium text-slate-300">
                        Tile background color
                        <div className="flex items-center gap-3">
                          <input
                            type="color"
                            value={tile.background_color || "#82878f"}
                            onChange={(event) =>
                              updateTile(index, "background_color", event.target.value)
                            }
                            className="h-11 w-16 cursor-pointer rounded-lg border border-white/10 bg-[#080d16] p-1"
                            aria-label={`Choose background color for box ${index + 1}`}
                          />
                          <span className="font-mono text-xs text-slate-400">
                            {(tile.background_color || "#82878f").toUpperCase()}
                          </span>
                          <span className="text-xs text-slate-500">24% translucent on the homepage</span>
                        </div>
                      </label>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <label className="flex items-center gap-3 text-sm font-medium sm:col-span-2">
              <input
                type="checkbox"
                checked={draft.is_active}
                onChange={(event) =>
                  setDraft({ ...draft, is_active: event.target.checked })
                }
                className="h-4 w-4 accent-slate-200"
              />
              Active — show this banner on the homepage
            </label>

            {message ? (
              <p role="status" className="text-sm text-slate-200 sm:col-span-2">
                {message}
              </p>
            ) : null}

            <div className="flex flex-wrap gap-3 sm:col-span-2">
              <button
                disabled={saving}
                className="rounded-xl bg-white px-5 py-3 font-bold text-[#0b1220] transition hover:bg-slate-200 disabled:opacity-60"
              >
                {saving
                  ? "Saving..."
                  : editing === null
                    ? "Create Banner"
                    : "Save Changes"}
              </button>
              {editing !== null ? (
                <button
                  type="button"
                  onClick={reset}
                  className="rounded-xl border border-white/20 px-5 py-3 font-semibold transition hover:bg-white/5"
                >
                  Cancel edit
                </button>
              ) : null}
            </div>
          </form>

          <section>
            <div className="mb-4 flex items-center justify-between gap-4">
              <h2 className="text-xl font-bold">Existing banners</h2>
              <button
                type="button"
                onClick={() => void load()}
                className="text-sm font-semibold text-slate-300 hover:text-white"
              >
                Refresh
              </button>
            </div>

            {loading ? (
              <p className="py-8 text-slate-400">Loading banners...</p>
            ) : banners.length === 0 ? (
              <div className="rounded-2xl border border-white/10 bg-[#121a29] p-8 text-slate-400">
                No banners yet. Create one above to populate the homepage slider.
              </div>
            ) : (
              <div className="grid gap-5 md:grid-cols-2">
                {banners.map((banner) => (
                  <article
                    key={banner.id}
                    className="overflow-hidden rounded-2xl border border-white/10 bg-[#121a29]"
                  >
                    <div
                      className="relative aspect-[1920/650] overflow-hidden bg-[#101827]"
                      style={{
                        backgroundColor: banner.background_color || "#101827",
                        backgroundImage: banner.image_url
                          ? `linear-gradient(90deg,rgba(5,10,20,.76),rgba(5,10,20,.15)),url("${banner.image_url}")`
                          : undefined,
                        backgroundPosition: "center",
                        backgroundSize: "cover",
                      }}
                    >
                      <div className="absolute left-4 top-4 flex flex-wrap gap-2">
                        <span
                          className={`rounded-full px-3 py-1 text-xs font-bold ${
                            banner.is_active
                              ? "bg-emerald-400 text-black"
                              : "bg-slate-700 text-white"
                          }`}
                        >
                          {banner.is_active ? "ACTIVE" : "INACTIVE"}
                        </span>
                        <span className="rounded-full border border-white/20 bg-black/35 px-3 py-1 text-xs text-white">
                          Order {banner.sort_order}
                        </span>
                      </div>
                      <div className="absolute inset-x-4 bottom-4 drop-shadow-lg">
                        <h3 className="line-clamp-2 text-xl font-bold sm:text-2xl">
                          {banner.title}
                        </h3>
                        {banner.subtitle ? (
                          <p className="mt-1 line-clamp-2 text-sm text-slate-200">
                            {banner.subtitle}
                          </p>
                        ) : null}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-3 p-4">
                      <span className="text-xs text-slate-400">
                        {banner.feature_tiles?.length ?? 0} product boxes · Button: {banner.button_text || "Shop Products"}
                      </span>
                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={() => edit(banner)}
                          className="rounded-lg bg-slate-200 px-3 py-2 text-sm font-semibold text-slate-900 hover:bg-white"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => void toggle(banner)}
                          className="rounded-lg border border-white/15 px-3 py-2 text-sm font-semibold hover:bg-white/5"
                        >
                          {banner.is_active ? "Deactivate" : "Activate"}
                        </button>
                        <button
                          type="button"
                          onClick={() => void remove(banner)}
                          className="rounded-lg border border-red-400/30 px-3 py-2 text-sm font-semibold text-red-300 hover:bg-red-500/10"
                        >
                          Delete
                        </button>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>
        </div>
      </main>
    </ProtectedRoute>
  );
}
