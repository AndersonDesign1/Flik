import {
  BookIcon as Book,
  ArrowSquareOutIcon as ExternalLink,
  FileTextIcon as FileText,
  QuestionIcon as HelpCircle,
  EnvelopeSimpleIcon as Mail,
  ChatCircleIcon as MessageCircle,
  VideoCameraIcon as Video,
} from "@phosphor-icons/react/ssr";
import Link from "next/link";
import { Card } from "@/components/ui/card";
import { getViewerDashboardMode } from "@/lib/dashboard-mode";

const HELP_CATEGORIES = [
  {
    icon: Book,
    title: "Getting started",
    description: "Learn the basics of setting up your store",
    articles: 12,
    href: "#",
  },
  {
    icon: FileText,
    title: "Orders and shipping",
    description: "Managing orders, shipping, and returns",
    articles: 18,
    href: "#",
  },
  {
    icon: MessageCircle,
    title: "Customer support",
    description: "Best practices for customer communication",
    articles: 8,
    href: "#",
  },
  {
    icon: Video,
    title: "Video tutorials",
    description: "Step-by-step video guides",
    articles: 24,
    href: "#",
  },
];

const POPULAR_ARTICLES = [
  {
    title: "How to set up your first product",
    category: "Getting started",
    href: "#",
  },
  {
    title: "Understanding payout schedules",
    category: "Payouts",
    href: "#",
  },
  {
    title: "Managing inventory levels",
    category: "Products",
    href: "#",
  },
  {
    title: "Setting up shipping zones",
    category: "Shipping",
    href: "#",
  },
  {
    title: "Customizing email notifications",
    category: "Settings",
    href: "#",
  },
];

export default async function HelpCenterPage() {
  const dashboardMode = await getViewerDashboardMode();

  return (
    <div className="flex-1 space-y-6">
      <div>
        <h2 className="text-foreground text-lg font-semibold">Help centre</h2>
        <p className="text-muted-foreground text-sm">
          Find answers and get support for your store.
        </p>
      </div>

      <Card className="p-6">
        <div className="mx-auto max-w-xl text-center">
          <HelpCircle className="text-muted-foreground/50 mx-auto h-12 w-12" />
          <h3 className="text-foreground mt-4 text-lg font-semibold">
            How can we help you?
          </h3>
          <div className="relative mt-4">
            <input
              className="border-input bg-background ring-offset-background placeholder:text-muted-foreground focus:ring-ring h-12 w-full rounded-lg border px-4 text-sm focus:ring-2 focus:ring-offset-2 focus:outline-none"
              placeholder="Search for articles, guides, and more..."
              type="text"
            />
          </div>
        </div>
      </Card>

      {dashboardMode === "demo" ? (
        <>
          <div>
            <h3 className="text-foreground mb-4 text-sm font-medium">
              Browse by Category
            </h3>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {HELP_CATEGORIES.map((category) => (
                <Link href={category.href} key={category.title}>
                  <Card className="hover:bg-primary-violet-50 h-full p-5 transition-all">
                    <category.icon className="text-muted-foreground h-8 w-8" />
                    <h4 className="text-foreground mt-3 text-sm font-semibold">
                      {category.title}
                    </h4>
                    <p className="text-muted-foreground mt-1 text-xs">
                      {category.description}
                    </p>
                    <p className="text-muted-foreground/60 mt-3 text-xs">
                      {category.articles} articles
                    </p>
                  </Card>
                </Link>
              ))}
            </div>
          </div>

          <div>
            <h3 className="text-foreground mb-4 text-sm font-medium">
              Popular Articles
            </h3>
            <Card>
              <div className="divide-border/40 divide-y">
                {POPULAR_ARTICLES.map((article) => (
                  <Link
                    className="hover:bg-muted/50 flex items-center justify-between p-4 transition-colors"
                    href={article.href}
                    key={article.title}
                  >
                    <div>
                      <p className="text-foreground text-sm font-medium">
                        {article.title}
                      </p>
                      <p className="text-muted-foreground mt-0.5 text-xs">
                        {article.category}
                      </p>
                    </div>
                    <ExternalLink className="text-muted-foreground h-4 w-4" />
                  </Link>
                ))}
              </div>
            </Card>
          </div>
        </>
      ) : (
        <Card className="p-6">
          <p className="text-muted-foreground text-sm">
            Help content will appear as your workspace activity grows.
          </p>
        </Card>
      )}

      <Card className="p-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className="bg-primary-violet-50 flex h-12 w-12 items-center justify-center rounded-lg">
              <Mail className="text-primary h-6 w-6" />
            </div>
            <div>
              <h4 className="text-foreground text-sm font-semibold">
                Need more help?
              </h4>
              <p className="text-muted-foreground text-xs">
                Contact our support team for personalized assistance.
              </p>
            </div>
          </div>
          <Link
            className="bg-primary text-primary-foreground hover:bg-primary/90 rounded-lg px-4 py-2 text-sm font-medium transition-colors"
            href="mailto:support@flik.shop"
          >
            Contact Support
          </Link>
        </div>
      </Card>
    </div>
  );
}
