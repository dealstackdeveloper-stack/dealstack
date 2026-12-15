
import Link from "next/link";

const quickCategories = [
  {
    label: "NVR",
    category: "Surveillance Systems",
    subcategory: "NVR",
  },
  {
    label: "DVR",
    category: "Surveillance Systems",
    subcategory: "DVR",
  },
  {
    label: "IP Cameras",
    category: "Surveillance Systems",
    subcategory: "IP Cameras",
  },
  {
    label: "Analog Cameras",
    category: "Surveillance Systems",
    subcategory: "Analog Cameras",
  },
  {
    label: "PTZ Cameras",
    category: "Surveillance Systems",
    subcategory: "PTZ Cameras",
  },
  {
    label: "Switches",
    category: "Networking Equipment",
    subcategory: "Switches",
  },
  {
    label: "Routers",
    category: "Networking Equipment",
    subcategory: "Routers",
  },
  {
    label: "Access Points",
    category: "Networking Equipment",
    subcategory: "Access Points",
  },
  {
    label: "Fiber Optics",
    category: "Networking Equipment",
    subcategory: "Fiber Optics",
  },
  {
    label: "SFP Modules",
    category: "Networking Equipment",
    subcategory: "SFP Modules",
  },
];

export default function HomeSubcategories() {
  return (
    <section
      aria-label="Quick product categories"
      className="border-b border-white/10 bg-[#101827]"
    >
      {/* COMPACT NAVY SUBCATEGORY BAR */}
      <div className="mx-auto flex max-w-[1600px] items-center gap-4 px-4 py-2 sm:px-6 lg:px-8">

        <p className="hidden shrink-0 text-[10px] font-bold uppercase tracking-wider text-white/70 sm:block">
          Categories
        </p>

        <div className="flex min-w-0 flex-1 items-center gap-2 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {quickCategories.map((item) => (
            <Link
              key={`${item.category}-${item.subcategory}`}
              href={`/products?category=${encodeURIComponent(
                item.category
              )}&subcategory=${encodeURIComponent(item.subcategory)}`}
              className="shrink-0 rounded-full border border-white/25 px-3 py-1.5 text-xs font-medium text-white transition hover:border-yellow-400 hover:bg-yellow-400 hover:text-black sm:text-sm"
            >
              {item.label}
            </Link>
          ))}
        </div>

        <Link
          href="/products"
          className="hidden shrink-0 text-xs font-semibold text-white transition hover:text-yellow-400 sm:block"
        >
          All products →
        </Link>
      </div>
    </section>
  );
}
