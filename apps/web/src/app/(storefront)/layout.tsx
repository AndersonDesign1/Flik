import { Footer } from "@/components/storefront/footer";
import { Navbar } from "@/components/storefront/navbar";
import { BackgroundGrid } from "@/components/ui/background-grid";
import { CartProvider } from "@/contexts/cart-context";

export default function StorefrontLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <CartProvider>
      <div className="selection:bg-brand/10 selection:text-brand flex min-h-screen flex-col">
        <BackgroundGrid />
        <Navbar />
        <main className="flex-1 overflow-x-clip pt-16">{children}</main>
        <Footer />
      </div>
    </CartProvider>
  );
}
