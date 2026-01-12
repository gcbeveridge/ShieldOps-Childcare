import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  Clock,
  Search,
  Filter,
  Download,
  ShieldAlert,
  FileText,
  Users,
  Baby,
  Pill,
  CheckCircle,
  Eye,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { EventLog } from "@shared/schema";

const eventTypeIcons: Record<string, typeof Clock> = {
  incident_created: ShieldAlert,
  incident_updated: ShieldAlert,
  parent_notified: Users,
  parent_acknowledged: CheckCircle,
  medication_administered: Pill,
  policy_created: FileText,
  policy_updated: FileText,
  policy_acknowledged: CheckCircle,
  user_login: Users,
  user_logout: Users,
  child_enrolled: Baby,
  child_updated: Baby,
  guardian_added: Users,
  evidence_added: Eye,
};

const eventTypeLabels: Record<string, string> = {
  incident_created: "Incident Created",
  incident_updated: "Incident Updated",
  parent_notified: "Parent Notified",
  parent_acknowledged: "Parent Acknowledged",
  medication_administered: "Medication Administered",
  policy_created: "Policy Created",
  policy_updated: "Policy Updated",
  policy_acknowledged: "Policy Acknowledged",
  user_login: "User Login",
  user_logout: "User Logout",
  child_enrolled: "Child Enrolled",
  child_updated: "Child Updated",
  guardian_added: "Guardian Added",
  evidence_added: "Evidence Added",
};

const eventTypeColors: Record<string, string> = {
  incident_created: "bg-red-500/10 text-red-700 dark:text-red-400",
  incident_updated: "bg-orange-500/10 text-orange-700 dark:text-orange-400",
  parent_notified: "bg-blue-500/10 text-blue-700 dark:text-blue-400",
  parent_acknowledged: "bg-green-500/10 text-green-700 dark:text-green-400",
  medication_administered: "bg-purple-500/10 text-purple-700 dark:text-purple-400",
  policy_created: "bg-indigo-500/10 text-indigo-700 dark:text-indigo-400",
  policy_updated: "bg-indigo-500/10 text-indigo-700 dark:text-indigo-400",
  policy_acknowledged: "bg-green-500/10 text-green-700 dark:text-green-400",
  child_enrolled: "bg-teal-500/10 text-teal-700 dark:text-teal-400",
  child_updated: "bg-teal-500/10 text-teal-700 dark:text-teal-400",
  guardian_added: "bg-cyan-500/10 text-cyan-700 dark:text-cyan-400",
  evidence_added: "bg-amber-500/10 text-amber-700 dark:text-amber-400",
};

interface EventLogWithDetails extends EventLog {
  userName?: string;
  siteName?: string;
}

export default function EventsPage() {
  const [search, setSearch] = useState("");
  const [eventTypeFilter, setEventTypeFilter] = useState<string>("all");

  const { data: events, isLoading } = useQuery<EventLogWithDetails[]>({
    queryKey: ["/api/events"],
  });

  const filteredEvents = events?.filter((event) => {
    const matchesSearch =
      event.entityType.toLowerCase().includes(search.toLowerCase()) ||
      event.userName?.toLowerCase().includes(search.toLowerCase()) ||
      (event.metadata as any)?.description?.toLowerCase().includes(search.toLowerCase());
    const matchesType = eventTypeFilter === "all" || event.eventType === eventTypeFilter;
    return matchesSearch && matchesType;
  });

  const formatDateTime = (date: Date | string | null) => {
    if (!date) return "—";
    return new Date(date).toLocaleString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
      hour: "numeric",
      minute: "2-digit",
    });
  };

  const eventTypes = [...new Set(events?.map((e) => e.eventType) || [])];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-semibold" data-testid="text-events-title">Event Log</h1>
          <p className="text-muted-foreground">
            Immutable audit trail of all critical actions.
          </p>
        </div>
        <Button variant="outline" data-testid="button-export-events">
          <Download className="mr-2 h-4 w-4" />
          Export Log
        </Button>
      </div>

      <Card>
        <CardHeader className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <CardTitle className="text-base">Activity Timeline</CardTitle>
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative w-full sm:w-64">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search events..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-9"
                data-testid="input-search-events"
              />
            </div>
            <Select value={eventTypeFilter} onValueChange={setEventTypeFilter}>
              <SelectTrigger className="w-full sm:w-48" data-testid="select-event-type-filter">
                <Filter className="mr-2 h-4 w-4" />
                <SelectValue placeholder="Event Type" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Events</SelectItem>
                {eventTypes.map((type) => (
                  <SelectItem key={type} value={type}>
                    {eventTypeLabels[type] || type}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="space-y-4">
              {[1, 2, 3, 4, 5, 6].map((i) => (
                <div key={i} className="flex gap-4">
                  <Skeleton className="h-10 w-10 rounded-full flex-shrink-0" />
                  <div className="flex-1 space-y-2">
                    <Skeleton className="h-4 w-1/3" />
                    <Skeleton className="h-3 w-2/3" />
                    <Skeleton className="h-3 w-1/4" />
                  </div>
                </div>
              ))}
            </div>
          ) : filteredEvents && filteredEvents.length > 0 ? (
            <div className="relative">
              <div className="absolute left-5 top-0 bottom-0 w-px bg-border" />
              <div className="space-y-6">
                {filteredEvents.map((event) => {
                  const Icon = eventTypeIcons[event.eventType] || Clock;
                  const metadata = event.metadata as any;
                  return (
                    <div
                      key={event.id}
                      className="relative flex gap-4"
                      data-testid={`event-${event.id}`}
                    >
                      <div
                        className={`relative z-10 flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-full border bg-background ${
                          eventTypeColors[event.eventType] || "bg-muted"
                        }`}
                      >
                        <Icon className="h-4 w-4" />
                      </div>
                      <div className="flex-1 min-w-0 pb-6">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <div className="flex items-center gap-2 flex-wrap">
                              <Badge
                                variant="secondary"
                                className={eventTypeColors[event.eventType]}
                              >
                                {eventTypeLabels[event.eventType] || event.eventType}
                              </Badge>
                              <span className="text-sm font-medium">
                                {event.entityType} #{event.entityId.slice(0, 8)}
                              </span>
                            </div>
                            {metadata?.description && (
                              <p className="text-sm text-muted-foreground mt-1">
                                {metadata.description}
                              </p>
                            )}
                            <div className="flex items-center gap-3 mt-2 text-xs text-muted-foreground flex-wrap">
                              <span className="flex items-center gap-1">
                                <Clock className="h-3 w-3" />
                                {formatDateTime(event.createdAt)}
                              </span>
                              {event.userName && (
                                <span className="flex items-center gap-1">
                                  <Users className="h-3 w-3" />
                                  {event.userName}
                                </span>
                              )}
                              {event.siteName && (
                                <span>Site: {event.siteName}</span>
                              )}
                              {event.ipAddress && (
                                <span>IP: {event.ipAddress}</span>
                              )}
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ) : (
            <div className="text-center py-12">
              <Clock className="h-12 w-12 mx-auto text-muted-foreground/50 mb-4" />
              <h3 className="text-lg font-medium mb-2">No events found</h3>
              <p className="text-sm text-muted-foreground">
                {search || eventTypeFilter !== "all"
                  ? "Try adjusting your filters"
                  : "Events will appear here as actions are performed"}
              </p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
