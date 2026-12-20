import { ArrowRightIcon as ArrowRight } from "@phosphor-icons/react/ssr";
import Link from "next/link";

const CATEGORIES = [
  {
    slug: "templates",
    name: "Templates",
    description: "Website and app templates",
    count: 234,
    icon: "📄",
  },
  {
    slug: "ui-kits",
    name: "UI Kits",
    description: "Design systems and component libraries",
    count: 156,
    icon: "🎨",
  },
  {
    slug: "icons",
    name: "Icons",
    description: "Icon packs and sets",
    count: 89,
    icon: "✨",
  },
  {
    slug: "fonts",
    name: "Fonts",
    description: "Typography and font families",
    count: 67,
    icon: "🔤",
  },
  {
    slug: "illustrations",
    name: "Illustrations",
    description: "Vector illustrations and graphics",
    count: 123,
    icon: "🖼️",
  },
  {
    slug: "photos",
    name: "Photos",
    description: "Stock photos and images",
    count: 456,
    icon: "📷",
  },
  {
    slug: "courses",
    name: "Courses",
    description: "Video courses and tutorials",
    count: 45,
    icon: "🎓",
  },
  {
    slug: "ebooks",
    name: "eBooks",
    description: "Digital books and guides",
    count: 78,
    icon: "📚",
  },
];

export default function CategoriesPage() {
  return (
    <section className="relative w-full overflow-hidden px-4 py-24 sm:px-6 lg:px-8">
      {/* Background gradient */}
      <div className="pointer-events-none absolute inset-0 -z-10">
        <div className="from-primary-violet-100/40 absolute top-0 left-1/2 h-[500px] w-[700px] -translate-x-1/2 rounded-full bg-gradient-to-b to-transparent blur-3xl" />
      </div>

      <div className="mx-auto max-w-6xl">
        {/* Header */}
        <div className="fade-in slide-in-from-bottom-4 animate-in mb-16 text-center duration-500">
          <span className="border-border bg-card text-muted-foreground mb-4 inline-block rounded-full border px-3 py-1 text-sm font-medium">
            Explore Categories
          </span>
          <h1 className="font-display text-foreground mb-4 text-4xl font-bold tracking-tight">
            Browse Categories
          </h1>
          <p className="text-muted-foreground mx-auto max-w-xl text-lg">
            Discover thousands of digital products from talented creators around
            the world.
          </p>
        </div>

        {/* Categories Grid */}
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {CATEGORIES.map((category, index) => (
            <Link
              className="group fade-in slide-in-from-bottom-4 animate-in border-border bg-card hover:bg-primary-violet-50 dark:hover:bg-primary-violet-50/10 block h-full rounded-2xl border p-6 transition-all duration-500"
              href={`/categories/${category.slug}`}
              key={category.slug}
              style={{
                animationDelay: `${index * 50}ms`,
                animationFillMode: "backwards",
              }}
            >
              <div aria-hidden="true" className="mb-4 text-4xl">
                {category.icon}
              </div>
              <h2 className="text-foreground group-hover:text-primary-violet mb-1 text-lg font-semibold">
                {category.name}
              </h2>
              <p className="text-muted-foreground mb-4 text-sm">
                {category.description}
              </p>
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground text-sm">
                  {category.count} products
                </span>
                <ArrowRight className="text-muted-foreground group-hover:text-primary-violet h-4 w-4 transition-transform group-hover:translate-x-1" />
              </div>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
