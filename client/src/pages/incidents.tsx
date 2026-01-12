import { useState } from "react";
import { Link } from "wouter";
import { useQuery } from "@tanstack/react-query";
import {
  ShieldAlert,
  Search,
  Plus,
  MoreHorizontal,
  Clock,
  CheckCircle,
  AlertTriangle,
  Filter,
  Download,
  Eye,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { Incident } from "@shared/schema";

interface IncidentWithDetails extends Incident {
  childName?: string;
  siteName?: string;
  reportedByName?: string;
  pendingAcknowledgments?: number;
}

const severityColors = {
  minor: "bg-green-500/10 text-green-700 dark:text-green-400 border-green-500/20",
  moderate: "bg-yellow-500/10 text-yellow-700 dark:text-yellow-400 border-yellow-500/20",
  severe: "bg-orange-500/10 text-orange-700 dark:text-orange-400 border-orange-500/20",
  critical: "bg-red-500/10 text-red-700 dark:text-red-400 border-red-500/20",
};

const typeLabels = {
  injury: "Injury",
  behavior: "Behavior",
  illness: "Illness",
  near_miss: "Near Miss",
  other: "Other",
};

export default function IncidentsPage() {
  const [search, setSearch] = useState("");
  const [severityFilter, setSeverityFilter] = useState<string>("all");
  const [statusFilter, setStatusFilter] = useState<string>("all");

  const { data: incidents, isLoading } = useQuery<IncidentWithDetails[]>({
    queryKey: ["/api/incidents"],
  });

  const filteredIncidents = incidents?.filter((incident) => {
    const matchesSearch =
      incident.description.toLowerCase().includes(search.toLowerCase()) ||
      incident.childName?.toLowerCase().includes(search.toLowerCase());
    const matchesSeverity = severityFilter === "all" || incident.severity === severityFilter;
    const matchesStatus =
      statusFilter === "all" ||
      (statusFilter === "open" && !incident.isClosed) ||
      (statusFilter === "closed" && incident.isClosed);
    return matchesSearch && matchesSeverity && matchesStatus;
  });

  const formatDate = (date: Date | string) => {
    return new Date(date).toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
      hour: "numeric",
      minute: "2-digit",
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-semibold" data-testid="text-incidents-title">Incidents</h1>
          <p className="text-muted-foreground">
            Track and manage safety incidents with parent notifications.
          </p>
        </div>
        <Button asChild data-testid="button-report-incident">
          <Link href="/incidents/new">
            <Plus className="mr-2 h-4 w-4" />
            Report Incident
          </Link>
        </Button>
      </div>

      <Card>
        <CardHeader className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <CardTitle className="text-base">All Incidents</CardTitle>
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative w-full sm:w-64">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search incidents..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-9"
                data-testid="input-search-incidents"
              />
            </div>
            <Select value={severityFilter} onValueChange={setSeverityFilter}>
              <SelectTrigger className="w-full sm:w-36" data-testid="select-severity-filter">
                <Filter className="mr-2 h-4 w-4" />
                <SelectValue placeholder="Severity" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Severity</SelectItem>
                <SelectItem value="minor">Minor</SelectItem>
                <SelectItem value="moderate">Moderate</SelectItem>
                <SelectItem value="severe">Severe</SelectItem>
                <SelectItem value="critical">Critical</SelectItem>
              </SelectContent>
            </Select>
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-full sm:w-32" data-testid="select-status-filter">
                <SelectValue placeholder="Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Status</SelectItem>
                <SelectItem value="open">Open</SelectItem>
                <SelectItem value="closed">Closed</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="space-y-4">
              {[1, 2, 3, 4].map((i) => (
                <div key={i} className="p-4 border rounded-lg space-y-3">
                  <div className="flex items-start justify-between">
                    <Skeleton className="h-5 w-1/3" />
                    <Skeleton className="h-5 w-20" />
                  </div>
                  <Skeleton className="h-4 w-2/3" />
                  <Skeleton className="h-4 w-1/2" />
                </div>
              ))}
            </div>
          ) : filteredIncidents && filteredIncidents.length > 0 ? (
            <div className="space-y-4">
              {filteredIncidents.map((incident) => (
                <div
                  key={incident.id}
                  className={`p-4 border rounded-lg hover-elevate transition-all ${
                    !incident.isClosed ? "border-l-4" : ""
                  }`}
                  style={{
                    borderLeftColor: !incident.isClosed
                      ? incident.severity === "critical"
                        ? "rgb(239 68 68)"
                        : incident.severity === "severe"
                        ? "rgb(249 115 22)"
                        : incident.severity === "moderate"
                        ? "rgb(234 179 8)"
                        : "rgb(34 197 94)"
                      : undefined,
                  }}
                  data-testid={`card-incident-${incident.id}`}
                >
                  <div className="flex items-start justify-between gap-4">
                    <div className="space-y-2 flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <Badge className={severityColors[incident.severity as keyof typeof severityColors]}>
                          {incident.severity.charAt(0).toUpperCase() + incident.severity.slice(1)}
                        </Badge>
                        <Badge variant="secondary">
                          {typeLabels[incident.incidentType as keyof typeof typeLabels]}
                        </Badge>
                        {incident.isClosed ? (
                          <Badge variant="outline" className="text-green-600">
                            <CheckCircle className="mr-1 h-3 w-3" />
                            Closed
                          </Badge>
                        ) : (
                          <Badge variant="outline" className="text-amber-600">
                            <Clock className="mr-1 h-3 w-3" />
                            Open
                          </Badge>
                        )}
                        {incident.pendingAcknowledgments && incident.pendingAcknowledgments > 0 && (
                          <Badge variant="destructive">
                            <AlertTriangle className="mr-1 h-3 w-3" />
                            {incident.pendingAcknowledgments} pending
                          </Badge>
                        )}
                      </div>

                      <div>
                        <p className="font-medium">
                          {incident.childName || "Unknown Child"}
                        </p>
                        <p className="text-sm text-muted-foreground line-clamp-2">
                          {incident.description}
                        </p>
                      </div>

                      <div className="flex items-center gap-4 text-xs text-muted-foreground">
                        <span className="flex items-center gap-1">
                          <Clock className="h-3 w-3" />
                          {formatDate(incident.occurredAt)}
                        </span>
                        {incident.location && (
                          <span>Location: {incident.location}</span>
                        )}
                        {incident.reportedByName && (
                          <span>Reported by: {incident.reportedByName}</span>
                        )}
                      </div>
                    </div>

                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="icon" data-testid={`button-incident-menu-${incident.id}`}>
                          <MoreHorizontal className="h-4 w-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem asChild>
                          <Link href={`/incidents/${incident.id}`}>
                            <Eye className="mr-2 h-4 w-4" />
                            View Details
                          </Link>
                        </DropdownMenuItem>
                        <DropdownMenuItem asChild>
                          <Link href={`/incidents/${incident.id}/edit`}>
                            Edit Incident
                          </Link>
                        </DropdownMenuItem>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem asChild>
                          <Link href={`/incidents/${incident.id}/notify`}>
                            Send Parent Notification
                          </Link>
                        </DropdownMenuItem>
                        <DropdownMenuItem>
                          <Download className="mr-2 h-4 w-4" />
                          Export Report
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-12">
              <ShieldAlert className="h-12 w-12 mx-auto text-muted-foreground/50 mb-4" />
              <h3 className="text-lg font-medium mb-2">No incidents found</h3>
              <p className="text-sm text-muted-foreground mb-4">
                {search || severityFilter !== "all" || statusFilter !== "all"
                  ? "Try adjusting your filters"
                  : "No incidents have been reported yet"}
              </p>
              {!search && severityFilter === "all" && statusFilter === "all" && (
                <Button asChild data-testid="button-report-first-incident">
                  <Link href="/incidents/new">
                    <Plus className="mr-2 h-4 w-4" />
                    Report Incident
                  </Link>
                </Button>
              )}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
