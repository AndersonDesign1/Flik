import { Doorstep } from "@/components/auth/doorstep";

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <Doorstep>{children}</Doorstep>;
}
