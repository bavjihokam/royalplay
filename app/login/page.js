import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { LoginForm } from "@/components/auth/LoginForm";

export const dynamic = "force-dynamic";
export const metadata = { title: "Sign In" };

export default async function LoginPage({ searchParams }) {
  const user = await getCurrentUser();
  if (user) redirect("/");
  const sp = await searchParams;
  const nextPath = sp?.next || "/";
  return <LoginForm nextPath={nextPath} />;
}
