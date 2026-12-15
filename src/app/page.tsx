
"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import Navbar from "@/components/Navbar";
import ProductCard from "@/components/ProductCard";
import CategoryCard from "@/components/CategoryCard";
import Footer from "@/components/Footer";
import HomeSubcategories from "@/components/HomeSubcategories";
import HomeBanner, { type Banner } from "@/components/HomeBanner";

type Product = {
  id: number;
  title: string;
  price: string;
  image: string;
  slug: string;
  category: string;
  is_active?: boolean;
};

const categories = [
  "Surveillance Systems",
  "Networking Switches & Routers",
  "Surveillance Hard Disk",
  "Gadget & Accessories",
];

export default function Home() {
  const [search, setSearch] = useState("");
  const [sortOption, setSortOption] = useState("default");
  const [products, setProducts] = useState<Product[]>([]);
  const [banners, setBanners] = useState<Banner[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let alive = true;

    async function load() {
      try {
        const [productResult, bannerResult] = await Promise.all([
          supabase.from("products").select("*").eq("is_active", true),
          supabase
            .from("homepage_banners")
            .select(
              "id,title,subtitle,image_url,button_text,link_url,background_color,feature_tiles,title_font_family,panel_color,panel_opacity"
            )
            .eq("is_active", true)
            .order("sort_order", { ascending: true }),
        ]);

        if (!alive) return;

        if (productResult.error) {
          // Compatibility fallback for product tables without an is_active column.
          const retry = await supabase.from("products").select("*");
          if (!alive) return;

          if (!retry.error) {
            setProducts((retry.data ?? []) as Product[]);
          } else {
            console.error("Failed to fetch products:", productResult.error);
          }
        } else {
          setProducts((productResult.data ?? []) as Product[]);
        }

        if (bannerResult.error) {
          console.error("Failed to fetch homepage banners:", bannerResult.error);
          setBanners([]);
        } else {
          setBanners((bannerResult.data ?? []) as Banner[]);
        }
      } catch (error) {
        console.error("Homepage loading error:", error);
      } finally {
        if (alive) setLoading(false);
      }
    }

    void load();

    return () => {
      alive = false;
    };
  }, []);

  const filteredProducts = useMemo(
    () =>
      products
        .filter((product) => {
          const query = search.trim().toLowerCase();
          return (
            String(product.title ?? "").toLowerCase().includes(query) ||
            String(product.category ?? "").toLowerCase().includes(query)
          );
        })
        .sort((a, b) => {
          if (sortOption === "low-high") {
            return Number(a.price) - Number(b.price);
          }

          if (sortOption === "high-low") {
            return Number(b.price) - Number(a.price);
          }

          if (sortOption === "a-z") {
            return String(a.title ?? "").localeCompare(String(b.title ?? ""));
          }

          return 0;
        }),
    [products, search, sortOption]
  );

  function selectCategory(category: string) {
    window.location.href = `/products?category=${encodeURIComponent(category)}`;
  }

  return (
    <main className="min-h-screen bg-white text-slate-900">
      <Navbar />

      <HomeSubcategories />

      {/* Homepage banner: content is loaded from the existing banner manager. */}
      <HomeBanner banners={banners} />

      {/* Search and sorting */}
      <section className="border-y border-slate-200 bg-slate-50 px-5 py-8 sm:px-8">
        <div className="mx-auto flex max-w-7xl flex-col gap-3 sm:flex-row">
          <label className="sr-only" htmlFor="home-search">
            Search products
          </label>
          <input
            id="home-search"
            type="search"
            placeholder="Search products by name or category..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            className="min-w-0 flex-1 rounded-xl border border-slate-200 bg-white px-5 py-3.5 outline-none transition focus:border-yellow-400 focus:ring-2 focus:ring-yellow-100"
          />

          <label className="sr-only" htmlFor="home-sort">
            Sort products
          </label>
          <select
            id="home-sort"
            value={sortOption}
            onChange={(event) => setSortOption(event.target.value)}
            className="rounded-xl border border-slate-200 bg-white px-4 py-3.5 outline-none focus:border-yellow-400"
          >
            <option value="default">Default sorting</option>
            <option value="low-high">Price: Low to High</option>
            <option value="high-low">Price: High to Low</option>
            <option value="a-z">Alphabetical: A–Z</option>
          </select>
        </div>
      </section>

      {/* Featured products by category */}
      <div className="mx-auto max-w-7xl px-5 py-12 sm:px-8 md:py-16">
        {categories.map((category, index) => {
          const list = filteredProducts
            .filter((product) => product.category === category)
            .slice(0, 4);

          return (
            <section key={category} className="mb-16 last:mb-0">
              <div className="mb-7 flex flex-wrap items-end justify-between gap-3">
                <div>
                  <p className="text-xs font-bold uppercase tracking-[.18em] text-yellow-700">
                    Featured collection 0{index + 1}
                  </p>
                  <h2 className="mt-2 text-2xl font-black sm:text-3xl">
                    {category}
                  </h2>
                  <p className="mt-2 text-sm text-slate-500">
                    Selected products from this category.
                  </p>
                </div>

                <Link
                  href={`/products?category=${encodeURIComponent(category)}`}
                  className="font-bold text-slate-800 hover:text-yellow-700"
                >
                  View category →
                </Link>
              </div>

              {loading ? (
                <p className="py-8 text-slate-500">Loading products...</p>
              ) : list.length ? (
                <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
                  {list.map((product) => (
                    <div
                      key={product.id}
                      className="[&>a>div]:border-slate-200 [&>a>div]:bg-white [&>a>div]:text-slate-900 [&>a>div]:shadow-sm [&>a>div]:hover:border-yellow-400 [&_p]:text-slate-500"
                    >
                      <ProductCard
                        title={product.title}
                        price={String(product.price ?? "0")}
                        image={
                          product.image ||
                          "/images/CP-GPC-DA24PL2C-SE-V2-dealstack.jpg"
                        }
                        slug={product.slug}
                      />
                    </div>
                  ))}
                </div>
              ) : (
                <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50 px-6 py-8 text-center text-slate-500">
                  {search
                    ? "No matching products in this category."
                    : "Products in this category will appear here."}
                </div>
              )}
            </section>
          );
        })}
      </div>

      {/* SHOP BY CATEGORY — MOVED BELOW ALL FEATURED COLLECTIONS */}
      <section
        id="shop-categories"
        className="mx-auto max-w-7xl scroll-mt-6 px-5 py-14 sm:px-8 md:py-16"
      >
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-sm font-bold uppercase tracking-[.18em] text-yellow-600">
              Browse the store
            </p>
            <h2 className="mt-2 text-3xl font-black sm:text-4xl">
              Shop by Category
            </h2>
            <p className="mt-3 text-slate-500">
              Find the right equipment for your setup.
            </p>
          </div>

          <Link
            href="/products"
            className="font-bold text-slate-800 hover:text-yellow-700"
          >
            All products →
          </Link>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {categories.map((category) => (
            <div
              key={category}
              className="[&>button]:h-full [&>button]:border-slate-200 [&>button]:bg-slate-50 [&>button]:text-slate-900 [&>button]:hover:border-yellow-400 [&>button]:hover:bg-yellow-50"
            >
              <CategoryCard
                title={category}
                onClick={() => selectCategory(category)}
              />
            </div>
          ))}
        </div>
      </section>

      <Footer />
    </main>
  );
}
