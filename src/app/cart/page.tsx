"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { useCart } from "@/context/CartContext";
import { supabase } from "@/lib/supabase";

type Product = {
  id: number;
  slug: string;
  title: string;
  category: string;
  price: number | string;
  image: string;
};

export default function CartPage() {
  const {
    cart,
    addToCart,
    removeFromCart,
    increaseQuantity,
    decreaseQuantity,
  } = useCart();

  const [recommendedProducts, setRecommendedProducts] = useState<Product[]>([]);
  const [productsLoading, setProductsLoading] = useState(true);

  const totalPrice = useMemo(
    () =>
      cart.reduce(
        (total, item) => total + Number(item.price) * item.quantity,
        0
      ),
    [cart]
  );

  const totalItems = cart.reduce((total, item) => total + item.quantity, 0);

  const formatPrice = (price: number) =>
    `₹${price.toLocaleString("en-IN", { maximumFractionDigits: 2 })}`;

  useEffect(() => {
    let cancelled = false;

    async function fetchRecommendedProducts() {
      setProductsLoading(true);

      const { data, error } = await supabase
        .from("products")
        .select("id, slug, title, category, price, image")
        .order("title", { ascending: true })
        .limit(12);

      if (cancelled) return;

      if (error) {
        console.error("Error fetching recommended products:", error);
        setRecommendedProducts([]);
      } else {
        setRecommendedProducts((data ?? []) as Product[]);
      }

      setProductsLoading(false);
    }

    void fetchRecommendedProducts();

    return () => {
      cancelled = true;
    };
  }, []);

  const cartProductIds = useMemo(
    () => new Set(cart.map((item) => String(item.id))),
    [cart]
  );

  const productsToShow = recommendedProducts
    .filter((product) => !cartProductIds.has(String(product.id)))
    .slice(0, 4);

  function handleAddToCart(product: Product) {
    addToCart({
      id: product.id,
      slug: product.slug,
      title: product.title,
      price: String(product.price),
      image: product.image || "/images/placeholder.png",
      quantity: 1,
    });
  }

  return (
    <>
      <Navbar />

      <main className="min-h-screen bg-white text-slate-900">
        {/* Compact cart header */}
        <section className="border-b border-white/10 bg-[#101827] text-white">
          <div className="mx-auto max-w-7xl px-5 py-5 sm:px-8 sm:py-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <div className="flex items-center gap-2 text-xs text-gray-300 sm:text-sm">
                  <Link href="/" className="transition hover:text-yellow-400">
                    Home
                  </Link>
                  <span>/</span>
                  <span className="text-yellow-400">Shopping Cart</span>
                </div>

                <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1">
                  <h1 className="text-2xl font-black tracking-tight sm:text-3xl">
                    Shopping Cart
                  </h1>
                  <p className="text-sm text-gray-300">
                    Review your products before checkout.
                  </p>
                </div>
              </div>

              <div className="rounded-xl border border-white/15 bg-white/5 px-4 py-2.5">
                <p className="text-xs text-gray-300">Items in your cart</p>
                <p className="mt-0.5 text-xl font-bold text-yellow-400">
                  {totalItems}
                </p>
              </div>
            </div>
          </div>
        </section>

        <div className="mx-auto max-w-7xl px-5 py-7 sm:px-8 sm:py-9">
          <div className="mb-6">
            <Link
              href="/products"
              className="inline-flex items-center gap-2 rounded-lg border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:border-yellow-400 hover:bg-yellow-50 hover:text-slate-900"
            >
              <span aria-hidden="true">←</span> Back to shopping
            </Link>
          </div>

          {cart.length === 0 ? (
            <div className="mx-auto max-w-xl rounded-3xl border border-slate-200 bg-white px-6 py-14 text-center shadow-sm sm:px-12">
              <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-2xl bg-yellow-400/10 text-yellow-500">
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.6"
                  className="h-10 w-10"
                  aria-hidden="true"
                >
                  <path
                    d="M3 3h2l2.4 12.2a2 2 0 0 0 2 1.6h8.8a2 2 0 0 0 1.9-1.5L22 8H6"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  <circle cx="10" cy="20" r="1" />
                  <circle cx="18" cy="20" r="1" />
                </svg>
              </div>

              <h2 className="mt-6 text-2xl font-bold text-slate-900">
                Your cart is waiting
              </h2>
              <p className="mt-3 leading-7 text-slate-600">
                You haven&apos;t added any products yet. Explore our collection
                and find the right technology for your needs.
              </p>

              <Link
                href="/products"
                className="mt-8 inline-flex items-center justify-center gap-2 rounded-xl bg-yellow-400 px-6 py-3.5 font-bold text-black transition hover:bg-yellow-300"
              >
                Continue Shopping <span aria-hidden="true">→</span>
              </Link>
            </div>
          ) : (
            <div className="grid grid-cols-1 items-start gap-7 lg:grid-cols-[1fr_350px] xl:grid-cols-[1fr_390px]">
              {/* Cart items */}
              <section className="min-w-0">
                <div className="mb-4 flex items-center justify-between gap-4">
                  <h2 className="text-xl font-bold text-slate-900 sm:text-2xl">
                    Cart Items
                  </h2>
                  <Link
                    href="/products"
                    className="text-sm font-semibold text-yellow-700 transition hover:text-yellow-800"
                  >
                    + Add more
                  </Link>
                </div>

                <div className="space-y-4">
                  {cart.map((item, index) => (
                    <article
                      key={`${item.id}-${index}`}
                      className="group rounded-2xl border border-[#101827]/15 bg-[#101827] p-4 text-white transition duration-200 hover:border-yellow-400/50 sm:p-5"
                    >
                      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:gap-5">
                        <Link
                          href={`/products/${item.slug || item.id}`}
                          className="relative flex h-36 w-full shrink-0 items-center justify-center overflow-hidden rounded-xl bg-white p-3 sm:h-32 sm:w-32"
                        >
                          <Image
                            src={item.image || "/images/placeholder.png"}
                            alt={item.title}
                            width={200}
                            height={200}
                            className="h-full w-full object-contain transition duration-300 group-hover:scale-105"
                          />
                        </Link>

                        <div className="min-w-0 flex-1">
                          <Link
                            href={`/products/${item.slug || item.id}`}
                            className="inline-block text-lg font-bold transition hover:text-yellow-400 sm:text-xl"
                          >
                            {item.title}
                          </Link>

                          <p className="mt-2 text-sm text-gray-300">
                            Quality technology from Dealstack
                          </p>

                          <p className="mt-3 text-sm text-gray-400">
                            Unit price:{" "}
                            <span className="font-semibold text-gray-200">
                              {formatPrice(Number(item.price))}
                            </span>
                          </p>

                          <div className="mt-4 flex items-center gap-3">
                            <span className="mr-1 text-xs font-semibold uppercase tracking-wider text-gray-400">
                              Qty
                            </span>

                            <button
                              type="button"
                              onClick={() => decreaseQuantity(item.id)}
                              aria-label={`Decrease quantity of ${item.title}`}
                              className="flex h-9 w-9 items-center justify-center rounded-lg border border-white/10 bg-[#101827] text-lg font-bold transition hover:border-yellow-400 hover:bg-yellow-400 hover:text-black"
                            >
                              −
                            </button>

                            <span
                              className="min-w-6 text-center font-bold tabular-nums"
                              aria-live="polite"
                            >
                              {item.quantity}
                            </span>

                            <button
                              type="button"
                              onClick={() => increaseQuantity(item.id)}
                              aria-label={`Increase quantity of ${item.title}`}
                              className="flex h-9 w-9 items-center justify-center rounded-lg border border-white/10 bg-[#101827] text-lg font-bold transition hover:border-yellow-400 hover:bg-yellow-400 hover:text-black"
                            >
                              +
                            </button>
                          </div>
                        </div>

                        <div className="flex items-center justify-between gap-4 border-t border-white/10 pt-4 sm:flex-col sm:items-end sm:border-0 sm:pt-0">
                          <div className="text-right">
                            <p className="text-xs text-gray-400">Item total</p>
                            <p className="mt-1 text-xl font-black text-yellow-400 sm:text-2xl">
                              {formatPrice(Number(item.price) * item.quantity)}
                            </p>
                          </div>

                          <button
                            type="button"
                            onClick={() => removeFromCart(index)}
                            className="inline-flex items-center gap-2 rounded-lg border border-red-500/20 px-3 py-2 text-sm font-semibold text-red-400 transition hover:border-red-500/50 hover:bg-red-500/10 hover:text-red-300"
                          >
                            <svg
                              viewBox="0 0 24 24"
                              fill="none"
                              stroke="currentColor"
                              strokeWidth="1.8"
                              className="h-4 w-4"
                              aria-hidden="true"
                            >
                              <path
                                d="M3 6h18M8 6V4h8v2m-11 0 1 14h12l1-14M10 10v6m4-6v6"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                              />
                            </svg>
                            Remove
                          </button>
                        </div>
                      </div>
                    </article>
                  ))}
                </div>
              </section>

              {/* Order summary */}
              <aside className="lg:sticky lg:top-24">
                <div className="overflow-hidden rounded-2xl border border-[#101827]/15 bg-[#101827] text-white">
                  <div className="border-b border-white/10 px-5 py-5 sm:px-6">
                    <h2 className="text-xl font-bold">Order Summary</h2>
                    <p className="mt-1 text-sm text-gray-300">
                      Check your total before checkout.
                    </p>
                  </div>

                  <div className="space-y-4 px-5 py-6 sm:px-6">
                    <div className="flex justify-between gap-4 text-sm">
                      <span className="text-gray-300">Subtotal</span>
                      <span className="font-semibold">
                        {formatPrice(totalPrice)}
                      </span>
                    </div>

                    <div className="flex justify-between gap-4 text-sm">
                      <span className="text-gray-300">Delivery</span>
                      <span className="text-right text-gray-300">
                        Calculated at checkout
                      </span>
                    </div>

                    <div className="border-t border-dashed border-white/20 pt-5">
                      <div className="flex items-center justify-between gap-4">
                        <span className="text-base font-bold">Total</span>
                        <span className="text-2xl font-black text-yellow-400">
                          {formatPrice(totalPrice)}
                        </span>
                      </div>
                      <p className="mt-2 text-xs leading-5 text-gray-400">
                        Final delivery charges and applicable taxes, if any,
                        will be confirmed during checkout.
                      </p>
                    </div>

                    <Link
                      href="/checkout"
                      className="flex w-full items-center justify-center gap-2 rounded-xl bg-yellow-400 px-5 py-4 font-extrabold text-black shadow-lg shadow-yellow-400/10 transition hover:-translate-y-0.5 hover:bg-yellow-300 hover:shadow-yellow-400/20"
                    >
                      Proceed to Checkout
                      <svg
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        className="h-5 w-5"
                        aria-hidden="true"
                      >
                        <path
                          d="M5 12h14m-6-6 6 6-6 6"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                      </svg>
                    </Link>

                    <div className="flex items-center justify-center gap-2 pt-1 text-xs text-gray-400">
                      <svg
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.7"
                        className="h-4 w-4 text-yellow-400"
                        aria-hidden="true"
                      >
                        <rect x="4" y="10" width="16" height="11" rx="2" />
                        <path d="M8 10V7a4 4 0 0 1 8 0v3" />
                      </svg>
                      Your order details are handled securely.
                    </div>
                  </div>
                </div>
              </aside>
            </div>
          )}

          {/* More products */}
          <section className="mt-14 border-t border-slate-200 pt-9 sm:mt-16">
            <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.18em] text-yellow-700">
                  Keep exploring
                </p>
                <h2 className="mt-1 text-2xl font-black text-slate-900 sm:text-3xl">
                  More Products
                </h2>
                <p className="mt-2 text-sm text-slate-600">
                  Discover more technology from Dealstack.
                </p>
              </div>

              <Link
                href="/products"
                className="text-sm font-bold text-slate-700 transition hover:text-yellow-700"
              >
                View all products →
              </Link>
            </div>

            {productsLoading ? (
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
                {Array.from({ length: 4 }).map((_, index) => (
                  <div key={index} className="animate-pulse">
                    <div className="aspect-square rounded-xl bg-slate-100" />
                    <div className="mt-3 h-4 w-3/4 rounded bg-slate-100" />
                    <div className="mt-2 h-4 w-1/2 rounded bg-slate-100" />
                  </div>
                ))}
              </div>
            ) : productsToShow.length > 0 ? (
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-2 sm:gap-5 lg:grid-cols-4">
                {productsToShow.map((product) => (
                  <article
                    key={product.id}
                    className="group flex min-w-0 flex-col overflow-hidden rounded-xl border border-slate-200 bg-white transition duration-200 hover:-translate-y-1 hover:shadow-lg"
                  >
                    <Link
                      href={`/products/${product.slug}`}
                      className="relative block aspect-square overflow-hidden bg-white p-3"
                    >
                      {product.image ? (
                        <Image
                          src={product.image}
                          alt={product.title}
                          width={500}
                          height={500}
                          className="h-full w-full object-contain transition duration-300 group-hover:scale-105"
                        />
                      ) : (
                        <div className="flex h-full items-center justify-center text-sm text-slate-400">
                          Image unavailable
                        </div>
                      )}
                    </Link>

                    <div className="flex flex-1 flex-col px-3 pb-3 pt-2 sm:px-4 sm:pb-4">
                      <p className="line-clamp-1 text-[10px] font-bold uppercase tracking-wider text-yellow-700">
                        {product.category || "Technology"}
                      </p>
                      <Link
                        href={`/products/${product.slug}`}
                        className="mt-1 line-clamp-2 min-h-10 text-sm font-bold text-slate-900 transition hover:text-yellow-700"
                      >
                        {product.title}
                      </Link>

                      <p className="mt-2 text-base font-black text-slate-900">
                        {formatPrice(Number(product.price))}
                      </p>

                      <button
                        type="button"
                        onClick={() => handleAddToCart(product)}
                        className="mt-3 w-full rounded-lg bg-yellow-400 px-3 py-2.5 text-xs font-extrabold text-black transition hover:bg-yellow-300 sm:text-sm"
                      >
                        Add to Cart
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            ) : (
              <p className="rounded-xl border border-slate-200 bg-slate-50 px-5 py-8 text-center text-sm text-slate-500">
                More products will appear here when they are available.
              </p>
            )}
          </section>
        </div>
      </main>

      <Footer />
    </>
  );
}
