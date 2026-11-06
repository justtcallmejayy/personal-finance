import { createClient } from "@/lib/supabase/server";
import { TopBar } from "@/components/navigation/top-bar";
import { BottomNav } from "@/components/navigation/bottom-nav";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  return (
    <div className="flex flex-1 flex-col">
      <TopBar userEmail={user?.email} />
      <div className="flex-1 pb-24 pt-3">{children}</div>
      <BottomNav />
    </div>
  );
}
