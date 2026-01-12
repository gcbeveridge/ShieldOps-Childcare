import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { ThemeProvider } from "@/components/theme-provider";
import { ThemeToggle } from "@/components/theme-toggle";
import { SidebarProvider, SidebarTrigger, SidebarInset } from "@/components/ui/sidebar";
import { AppSidebar } from "@/components/app-sidebar";
import { ShieldyAssistant } from "@/components/shieldy-assistant";
import { useAuth } from "@/hooks/use-auth";
import { Skeleton } from "@/components/ui/skeleton";

import LandingPage from "@/pages/landing";
import DashboardPage from "@/pages/dashboard";
import ChildrenPage from "@/pages/children";
import ChildFormPage from "@/pages/child-form";
import GuardiansPage from "@/pages/guardians";
import IncidentsPage from "@/pages/incidents";
import IncidentFormPage from "@/pages/incident-form";
import MedicationsPage from "@/pages/medications";
import PoliciesPage from "@/pages/policies";
import EventsPage from "@/pages/events";
import OrganizationsPage from "@/pages/organizations";
import SitesPage from "@/pages/sites";
import UsersPage from "@/pages/users";
import NotFound from "@/pages/not-found";

function AuthenticatedLayout({ children }: { children: React.ReactNode }) {
  const style = {
    "--sidebar-width": "16rem",
    "--sidebar-width-icon": "3rem",
  };

  return (
    <SidebarProvider style={style as React.CSSProperties}>
      <div className="flex min-h-screen w-full">
        <AppSidebar />
        <SidebarInset className="flex flex-col flex-1">
          <header className="sticky top-0 z-40 flex h-14 items-center justify-between gap-4 border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 px-4">
            <SidebarTrigger data-testid="button-sidebar-toggle" />
            <ThemeToggle />
          </header>
          <main className="flex-1 overflow-auto p-6">
            {children}
          </main>
        </SidebarInset>
      </div>
      <ShieldyAssistant />
    </SidebarProvider>
  );
}

function AppRouter() {
  const { user, isLoading } = useAuth();

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="space-y-4 text-center">
          <Skeleton className="h-12 w-12 rounded-full mx-auto" />
          <Skeleton className="h-4 w-32 mx-auto" />
        </div>
      </div>
    );
  }

  if (!user) {
    return <LandingPage />;
  }

  return (
    <AuthenticatedLayout>
      <Switch>
        <Route path="/" component={DashboardPage} />
        <Route path="/children" component={ChildrenPage} />
        <Route path="/children/new" component={ChildFormPage} />
        <Route path="/children/:id" component={ChildFormPage} />
        <Route path="/children/:id/edit" component={ChildFormPage} />
        <Route path="/guardians" component={GuardiansPage} />
        <Route path="/incidents" component={IncidentsPage} />
        <Route path="/incidents/new" component={IncidentFormPage} />
        <Route path="/incidents/:id" component={IncidentFormPage} />
        <Route path="/incidents/:id/edit" component={IncidentFormPage} />
        <Route path="/medications" component={MedicationsPage} />
        <Route path="/policies" component={PoliciesPage} />
        <Route path="/events" component={EventsPage} />
        <Route path="/organizations" component={OrganizationsPage} />
        <Route path="/sites" component={SitesPage} />
        <Route path="/users" component={UsersPage} />
        <Route component={NotFound} />
      </Switch>
    </AuthenticatedLayout>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider defaultTheme="light" storageKey="shieldops-theme">
        <TooltipProvider>
          <Toaster />
          <AppRouter />
        </TooltipProvider>
      </ThemeProvider>
    </QueryClientProvider>
  );
}

export default App;
