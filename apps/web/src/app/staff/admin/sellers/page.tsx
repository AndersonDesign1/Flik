import { redirect } from "next/navigation";

/** Stores live on the staff Sellers page; this older link goes there. */
export default function SuperAdminSellersPage() {
  redirect("/staff/sellers");
}
