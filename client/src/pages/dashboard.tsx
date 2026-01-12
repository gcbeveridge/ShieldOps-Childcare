import { Link } from "wouter";
import { useQuery } from "@tanstack/react-query";
import {
  Baby,
  ShieldAlert,
  Pill,
  Clock,
  AlertTriangle,
  CheckCircle,
  TrendingUp,
  Users,
  ArrowRight,
  FileText,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { useAuth } from "@/hooks/use-auth";

interface DashboardStats {
  totalChildren: number;
  activeIncidents: number;
  pendingAcknowledgments: number;
  medicationsToday: number;
  complianceRate: number;
}

interface RecentActivity {
  id: string;
  type: string;
  description: string;
  timestamp: string;
  severity?: string;
}

export default function DashboardPage() {
  const { user } = useAuth();

  const { data: stats, isLoading: statsLoading } = useQuery<DashboardStats>({
    queryKey: ["/api/dashboard/stats"],
  });

  const { data: recentActivity, isLoading: activityLoading } = useQuery<RecentActivity[]>({
    queryKey: ["/api/dashboard/activity"],
  });

  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return "Good morning";
    if (hour < 17) return "Good afternoon";
    return "Good evening";
  };

  return (
    <div className="space-y-8">
      <div className="space-y-2">
        <h1 className="text-3xl font-semibold" data-testid="text-dashboard-title">
          {getGreeting()}, {user?.firstName || "Director"}
        </h1>
        <p className="text-muted-foreground">
          Here's what's happening at your sites today.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <Card data-testid="card-stat-children">
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Children Enrolled</p>
                {statsLoading ? (
                  <Skeleton className="h-8 w-16 mt-1" />
                ) : (
                  <p className="text-2xl font-semibold">{stats?.totalChildren ?? 0}</p>
                )}
              </div>
              <div className="h-12 w-12 rounded-lg bg-blue-500/10 flex items-center justify-center">
                <Baby className="h-6 w-6 text-blue-600" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card data-testid="card-stat-incidents">
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Open Incidents</p>
                {statsLoading ? (
                  <Skeleton className="h-8 w-16 mt-1" />
                ) : (
                  <p className="text-2xl font-semibold">{stats?.activeIncidents ?? 0}</p>
                )}
              </div>
              <div className="h-12 w-12 rounded-lg bg-amber-500/10 flex items-center justify-center">
                <ShieldAlert className="h-6 w-6 text-amber-600" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card data-testid="card-stat-acknowledgments">
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Pending Acknowledgments</p>
                {statsLoading ? (
                  <Skeleton className="h-8 w-16 mt-1" />
                ) : (
                  <p className="text-2xl font-semibold">{stats?.pendingAcknowledgments ?? 0}</p>
                )}
              </div>
              <div className="h-12 w-12 rounded-lg bg-orange-500/10 flex items-center justify-center">
                <Clock className="h-6 w-6 text-orange-600" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card data-testid="card-stat-medications">
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Medications Today</p>
                {statsLoading ? (
                  <Skeleton className="h-8 w-16 mt-1" />
                ) : (
                  <p className="text-2xl font-semibold">{stats?.medicationsToday ?? 0}</p>
                )}
              </div>
              <div className="h-12 w-12 rounded-lg bg-green-500/10 flex items-center justify-center">
                <Pill className="h-6 w-6 text-green-600" />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        <Card className="lg:col-span-2" data-testid="card-recent-activity">
          <CardHeader className="flex flex-row items-center justify-between gap-2">
            <CardTitle className="text-base font-semibold">Recent Activity</CardTitle>
            <Button variant="ghost" size="sm" asChild>
              <Link href="/events">
                View All
                <ArrowRight className="ml-1 h-4 w-4" />
              </Link>
            </Button>
          </CardHeader>
          <CardContent>
            {activityLoading ? (
              <div className="space-y-4">
                {[1, 2, 3, 4].map((i) => (
                  <div key={i} className="flex items-start gap-4">
                    <Skeleton className="h-10 w-10 rounded-full" />
                    <div className="flex-1 space-y-2">
                      <Skeleton className="h-4 w-3/4" />
                      <Skeleton className="h-3 w-1/2" />
                    </div>
                  </div>
                ))}
              </div>
            ) : recentActivity && recentActivity.length > 0 ? (
              <div className="space-y-4">
                {recentActivity.map((activity) => (
                  <div key={activity.id} className="flex items-start gap-4">
                    <div className={`h-10 w-10 rounded-full flex items-center justify-center ${
                      activity.type === "incident" 
                        ? "bg-amber-500/10" 
                        : activity.type === "acknowledgment"
                        ? "bg-green-500/10"
                        : "bg-blue-500/10"
                    }`}>
                      {activity.type === "incident" ? (
                        <ShieldAlert className="h-5 w-5 text-amber-600" />
                      ) : activity.type === "acknowledgment" ? (
                        <CheckCircle className="h-5 w-5 text-green-600" />
                      ) : (
                        <FileText className="h-5 w-5 text-blue-600" />
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium truncate">{activity.description}</p>
                      <p className="text-xs text-muted-foreground">{activity.timestamp}</p>
                    </div>
                    {activity.severity && (
                      <Badge
                        variant={activity.severity === "critical" ? "destructive" : "secondary"}
                      >
                        {activity.severity}
                      </Badge>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-8">
                <Clock className="h-12 w-12 mx-auto text-muted-foreground/50 mb-3" />
                <p className="text-sm text-muted-foreground">No recent activity</p>
                <p className="text-xs text-muted-foreground mt-1">Activity will appear here as events occur</p>
              </div>
            )}
          </CardContent>
        </Card>

        <div className="space-y-6">
          <Card data-testid="card-compliance-score">
            <CardHeader>
              <CardTitle className="text-base font-semibold">Compliance Score</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center justify-center">
                <div className="relative h-32 w-32">
                  <svg className="h-32 w-32 -rotate-90" viewBox="0 0 100 100">
                    <circle
                      cx="50"
                      cy="50"
                      r="40"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="8"
                      className="text-muted"
                    />
                    <circle
                      cx="50"
                      cy="50"
                      r="40"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="8"
                      strokeDasharray={`${(stats?.complianceRate ?? 0) * 2.51} 251`}
                      className="text-green-600"
                      strokeLinecap="round"
                    />
                  </svg>
                  <div className="absolute inset-0 flex items-center justify-center">
                    {statsLoading ? (
                      <Skeleton className="h-8 w-12" />
                    ) : (
                      <span className="text-2xl font-semibold">{stats?.complianceRate ?? 0}%</span>
                    )}
                  </div>
                </div>
              </div>
              <div className="mt-4 flex items-center justify-center gap-2 text-sm text-muted-foreground">
                <TrendingUp className="h-4 w-4 text-green-600" />
                <span>+2% from last month</span>
              </div>
            </CardContent>
          </Card>

          <Card data-testid="card-quick-actions">
            <CardHeader>
              <CardTitle className="text-base font-semibold">Quick Actions</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              <Button variant="outline" className="w-full justify-start" asChild data-testid="button-report-incident">
                <Link href="/incidents/new">
                  <ShieldAlert className="mr-2 h-4 w-4" />
                  Report Incident
                </Link>
              </Button>
              <Button variant="outline" className="w-full justify-start" asChild data-testid="button-add-child">
                <Link href="/children/new">
                  <Baby className="mr-2 h-4 w-4" />
                  Add Child
                </Link>
              </Button>
              <Button variant="outline" className="w-full justify-start" asChild data-testid="button-log-medication">
                <Link href="/medications">
                  <Pill className="mr-2 h-4 w-4" />
                  Log Medication
                </Link>
              </Button>
              <Button variant="outline" className="w-full justify-start" asChild data-testid="button-view-policies">
                <Link href="/policies">
                  <FileText className="mr-2 h-4 w-4" />
                  View Policies
                </Link>
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>

      <Card data-testid="card-alerts">
        <CardHeader>
          <CardTitle className="text-base font-semibold flex items-center gap-2">
            <AlertTriangle className="h-5 w-5 text-amber-600" />
            Attention Required
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
            <div className="flex items-start gap-3 p-4 rounded-lg bg-amber-500/5 border border-amber-500/20">
              <AlertTriangle className="h-5 w-5 text-amber-600 flex-shrink-0 mt-0.5" />
              <div>
                <p className="text-sm font-medium">2 parent acknowledgments pending</p>
                <p className="text-xs text-muted-foreground mt-1">Oldest: 3 hours ago</p>
                <Button variant="link" size="sm" className="px-0 h-auto mt-2" asChild>
                  <Link href="/incidents">Review incidents</Link>
                </Button>
              </div>
            </div>
            <div className="flex items-start gap-3 p-4 rounded-lg bg-blue-500/5 border border-blue-500/20">
              <FileText className="h-5 w-5 text-blue-600 flex-shrink-0 mt-0.5" />
              <div>
                <p className="text-sm font-medium">1 policy requires acknowledgment</p>
                <p className="text-xs text-muted-foreground mt-1">Updated: Safety Procedures v2.1</p>
                <Button variant="link" size="sm" className="px-0 h-auto mt-2" asChild>
                  <Link href="/policies">View policy</Link>
                </Button>
              </div>
            </div>
            <div className="flex items-start gap-3 p-4 rounded-lg bg-green-500/5 border border-green-500/20">
              <Users className="h-5 w-5 text-green-600 flex-shrink-0 mt-0.5" />
              <div>
                <p className="text-sm font-medium">All staff certifications current</p>
                <p className="text-xs text-muted-foreground mt-1">Next review: Feb 15, 2026</p>
                <Button variant="link" size="sm" className="px-0 h-auto mt-2" asChild>
                  <Link href="/users">View team</Link>
                </Button>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
