import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/security/auth";
import { LoginForm } from "@/components/admin/LoginForm";

export const dynamic = "force-dynamic";

export default async function AdminLoginPage() {
  const user = await getCurrentUser();
  if (user) {
    redirect("/admin");
  }
  return <LoginForm />;
}
