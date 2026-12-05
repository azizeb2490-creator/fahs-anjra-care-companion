import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { Link, useRouterState } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import {
  LayoutDashboard,
  Users,
  ArrowLeftRight,
  BriefcaseBusiness,
  CalendarClock,
  NotebookPen,
  Moon,
  Sun,
  LogOut,
  Database,
  Loader2,
  Languages,
  FileText,
} from "lucide-react";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
  SidebarTrigger,
  SidebarInset,
} from "@/components/ui/sidebar";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { signOut, watchUser, type SessionUser } from "@/lib/auth";
import { isFirebaseConfigured } from "@/lib/firebase";
import { loadDemoData } from "@/lib/demo-data";
import { todayISO } from "@/lib/dates";
import { useI18n } from "@/lib/i18n";
import { FormProvider } from "./forms";
import { LoginScreen } from "./LoginScreen";

const DateCtx = createContext<{ date: string; setDate: (d: string) => void }>({
  date: "",
  setDate: () => {},
});
export const useSelectedDate = () => useContext(DateCtx);

function useTheme() {
  const [dark, setDark] = useState(false);
  useEffect(() => {
    setDark(localStorage.getItem("fahs-anjra:theme") === "dark");
  }, []);
  useEffect(() => {
    document.documentElement.classList.toggle("dark", dark);
    localStorage.setItem("fahs-anjra:theme", dark ? "dark" : "light");
  }, [dark]);
  return [dark, setDark] as const;
}

function AppSidebar({ email, onLogout }: { email: string; onLogout: () => void }) {
  const path = useRouterState({ select: (s) => s.location.pathname });
  const [dark, setDark] = useTheme();
  const { dir, t, toggleLang } = useI18n();
  const qc = useQueryClient();
  const [loading, setLoading] = useState(false);

  const nav = [
    { title: t.nav.dashboard, url: "/", icon: LayoutDashboard },
    { title: t.nav.residents, url: "/residents", icon: Users },
    { title: t.nav.movements, url: "/movements", icon: ArrowLeftRight },
    { title: t.nav.staff, url: "/staff", icon: BriefcaseBusiness },
    { title: t.nav.appointments, url: "/appointments", icon: CalendarClock },
    { title: t.nav.notes, url: "/notes", icon: NotebookPen },
    { title: t.nav.attestations, url: "/attestations", icon: FileText },
  ] as const;

  return (
    <Sidebar side={dir === "rtl" ? "right" : "left"} collapsible="icon" className="print:hidden">
      <SidebarHeader>
        <div className="flex items-center gap-2.5 px-1 py-1.5">
          <div className="grid size-8 shrink-0 place-items-center rounded-lg bg-linear-to-br from-primary to-primary-glow text-primary-foreground font-semibold text-sm">
            FA
          </div>
          <div className="min-w-0 group-data-[collapsible=icon]:hidden">
            <div className="truncate text-sm font-semibold">{t.app.shortName}</div>
            <div className="truncate text-[11px] text-muted-foreground">{t.app.subtitle}</div>
          </div>
        </div>
      </SidebarHeader>
      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel>{t.app.modules}</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {nav.map((n) => (
                <SidebarMenuItem key={n.url}>
                  <SidebarMenuButton asChild isActive={path === n.url} tooltip={n.title}>
                    <Link to={n.url}>
                      <n.icon />
                      <span>{n.title}</span>
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>
      <SidebarFooter>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton tooltip={t.app.switchLangLabel} onClick={toggleLang}>
              <Languages />
              <span>{t.app.switchLang}</span>
            </SidebarMenuButton>
          </SidebarMenuItem>
          <SidebarMenuItem>
            <SidebarMenuButton
              tooltip={t.app.loadDemoShort}
              disabled={loading}
              onClick={async () => {
                setLoading(true);
                try {
                  await loadDemoData();
                  await qc.invalidateQueries();
                  toast.success(t.app.demoLoaded);
                } catch {
                  toast.error(t.app.demoError);
                } finally {
                  setLoading(false);
                }
              }}
            >
              {loading ? <Loader2 className="animate-spin" /> : <Database />}
              <span>{t.app.loadDemo}</span>
            </SidebarMenuButton>
          </SidebarMenuItem>
          <SidebarMenuItem>
            <SidebarMenuButton
              tooltip={dark ? t.app.lightTheme : t.app.darkTheme}
              onClick={() => setDark(!dark)}
            >
              {dark ? <Sun /> : <Moon />}
              <span>{dark ? t.app.lightTheme : t.app.darkTheme}</span>
            </SidebarMenuButton>
          </SidebarMenuItem>
          <SidebarMenuItem>
            <SidebarMenuButton tooltip={t.app.logout} onClick={onLogout}>
              <LogOut />
              <span className="truncate">
                {t.app.logout} · <span dir="ltr">{email}</span>
              </span>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>
    </Sidebar>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  const [mounted, setMounted] = useState(false);
  const [user, setUser] = useState<SessionUser | undefined>(undefined);
  const [date, setDate] = useState(todayISO());
  const { t, toggleLang } = useI18n();
  useEffect(() => {
    setMounted(true);
    return watchUser(setUser);
  }, []);

  if (!mounted || user === undefined)
    return (
      <div className="grid min-h-screen place-items-center">
        <Loader2 className="size-5 animate-spin text-muted-foreground" />
      </div>
    );
  if (!user) return <LoginScreen onDone={() => watchUser(setUser)} />;

  return (
    <DateCtx.Provider value={{ date, setDate }}>
      <FormProvider>
        <SidebarProvider>
          <div className="flex min-h-screen w-full">
            <AppSidebar
              email={user.email}
              onLogout={async () => {
                await signOut();
                setUser(null);
              }}
            />
            <SidebarInset className="min-w-0">
              <header className="sticky top-0 z-10 flex h-12 items-center gap-2 border-b bg-background/80 px-3 backdrop-blur print:hidden">
                <SidebarTrigger />
                {!isFirebaseConfigured && (
                  <span className="rounded-full bg-warning/15 px-2.5 py-0.5 text-[11px] font-medium text-warning">
                    {t.app.demoBadge}
                  </span>
                )}
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={toggleLang}
                  className="ms-auto h-8 gap-1.5 px-2.5 text-xs"
                >
                  <Languages className="size-3.5" />
                  {t.app.switchLang}
                </Button>
              </header>
              <main className="flex-1 p-3 sm:p-5">{children}</main>
            </SidebarInset>
          </div>
        </SidebarProvider>
      </FormProvider>
    </DateCtx.Provider>
  );
}

export function PageHeader({
  title,
  subtitle,
  actions,
}: {
  title: string;
  subtitle?: string;
  actions?: ReactNode;
}) {
  return (
    <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        <h1 className="text-xl font-semibold tracking-tight">{title}</h1>
        {subtitle && (
          <p className="text-sm text-muted-foreground first-letter:uppercase">{subtitle}</p>
        )}
      </div>
      {actions && <div className="flex flex-wrap gap-2 print:hidden">{actions}</div>}
    </div>
  );
}
export { Button };
