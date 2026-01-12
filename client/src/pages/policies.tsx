import { useState } from "react";
import { Link } from "wouter";
import { useQuery } from "@tanstack/react-query";
import {
  FileText,
  Search,
  Plus,
  MoreHorizontal,
  CheckCircle,
  Clock,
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
import type { Policy } from "@shared/schema";

interface PolicyWithStats extends Policy {
  acknowledgedCount?: number;
  requiredCount?: number;
}

const authorityColors = {
  corporate: "bg-purple-500/10 text-purple-700 dark:text-purple-400",
  state: "bg-blue-500/10 text-blue-700 dark:text-blue-400",
  best_practice: "bg-green-500/10 text-green-700 dark:text-green-400",
};

export default function PoliciesPage() {
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState<string>("all");

  const { data: policies, isLoading } = useQuery<PolicyWithStats[]>({
    queryKey: ["/api/policies"],
  });

  const categories = [...new Set(policies?.map((p) => p.category) || [])];

  const filteredPolicies = policies?.filter((policy) => {
    const matchesSearch =
      policy.title.toLowerCase().includes(search.toLowerCase()) ||
      policy.content.toLowerCase().includes(search.toLowerCase());
    const matchesCategory = categoryFilter === "all" || policy.category === categoryFilter;
    return matchesSearch && matchesCategory;
  });

  const formatDate = (date: Date | string) => {
    return new Date(date).toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  };

  const getAcknowledgmentStatus = (policy: PolicyWithStats) => {
    if (!policy.requiresAcknowledgment) return null;
    const acked = policy.acknowledgedCount ?? 0;
    const required = policy.requiredCount ?? 0;
    if (acked >= required && required > 0) {
      return { status: "complete", label: `${acked}/${required}` };
    }
    return { status: "pending", label: `${acked}/${required}` };
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-semibold" data-testid="text-policies-title">
            Policies & Standards
          </h1>
          <p className="text-muted-foreground">
            Manage versioned policies with acknowledgment tracking.
          </p>
        </div>
        <Button asChild data-testid="button-add-policy">
          <Link href="/policies/new">
            <Plus className="mr-2 h-4 w-4" />
            Add Policy
          </Link>
        </Button>
      </div>

      <div className="grid md:grid-cols-3 gap-4">
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Active Policies</p>
                <p className="text-2xl font-semibold">
                  {policies?.filter((p) => p.isActive).length ?? 0}
                </p>
              </div>
              <div className="h-10 w-10 rounded-lg bg-blue-500/10 flex items-center justify-center">
                <FileText className="h-5 w-5 text-blue-600" />
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Pending Acknowledgments</p>
                <p className="text-2xl font-semibold">
                  {policies?.filter(
                    (p) =>
                      p.requiresAcknowledgment &&
                      (p.acknowledgedCount ?? 0) < (p.requiredCount ?? 1)
                  ).length ?? 0}
                </p>
              </div>
              <div className="h-10 w-10 rounded-lg bg-amber-500/10 flex items-center justify-center">
                <Clock className="h-5 w-5 text-amber-600" />
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Fully Acknowledged</p>
                <p className="text-2xl font-semibold">
                  {policies?.filter(
                    (p) =>
                      p.requiresAcknowledgment &&
                      (p.acknowledgedCount ?? 0) >= (p.requiredCount ?? 1) &&
                      (p.requiredCount ?? 0) > 0
                  ).length ?? 0}
                </p>
              </div>
              <div className="h-10 w-10 rounded-lg bg-green-500/10 flex items-center justify-center">
                <CheckCircle className="h-5 w-5 text-green-600" />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <CardTitle className="text-base">All Policies</CardTitle>
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative w-full sm:w-64">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search policies..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-9"
                data-testid="input-search-policies"
              />
            </div>
            <Select value={categoryFilter} onValueChange={setCategoryFilter}>
              <SelectTrigger className="w-full sm:w-40" data-testid="select-category-filter">
                <Filter className="mr-2 h-4 w-4" />
                <SelectValue placeholder="Category" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Categories</SelectItem>
                {categories.map((cat) => (
                  <SelectItem key={cat} value={cat}>
                    {cat}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="space-y-4">
              {[1, 2, 3, 4].map((i) => (
                <div key={i} className="p-4 border rounded-lg space-y-3">
                  <Skeleton className="h-5 w-1/3" />
                  <Skeleton className="h-4 w-2/3" />
                  <Skeleton className="h-4 w-1/2" />
                </div>
              ))}
            </div>
          ) : filteredPolicies && filteredPolicies.length > 0 ? (
            <div className="space-y-4">
              {filteredPolicies.map((policy) => {
                const ackStatus = getAcknowledgmentStatus(policy);
                return (
                  <div
                    key={policy.id}
                    className="p-4 border rounded-lg hover-elevate transition-all"
                    data-testid={`card-policy-${policy.id}`}
                  >
                    <div className="flex items-start justify-between gap-4">
                      <div className="space-y-2 flex-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-medium">{policy.title}</span>
                          <Badge variant="outline">v{policy.version}</Badge>
                          <Badge className={authorityColors[policy.authorityLevel as keyof typeof authorityColors] || "bg-muted"}>
                            {policy.authorityLevel === "corporate"
                              ? "Corporate Policy"
                              : policy.authorityLevel === "state"
                              ? "State Regulation"
                              : "Best Practice"}
                          </Badge>
                        </div>

                        <p className="text-sm text-muted-foreground line-clamp-2">
                          {policy.content.substring(0, 200)}...
                        </p>

                        <div className="flex items-center gap-4 text-xs text-muted-foreground flex-wrap">
                          <Badge variant="secondary">{policy.category}</Badge>
                          <span>Effective: {formatDate(policy.effectiveDate)}</span>
                          {policy.applicableStates && policy.applicableStates.length > 0 && (
                            <span>
                              States: {policy.applicableStates.join(", ")}
                            </span>
                          )}
                          {ackStatus && (
                            <span
                              className={`flex items-center gap-1 ${
                                ackStatus.status === "complete"
                                  ? "text-green-600"
                                  : "text-amber-600"
                              }`}
                            >
                              {ackStatus.status === "complete" ? (
                                <CheckCircle className="h-3 w-3" />
                              ) : (
                                <Clock className="h-3 w-3" />
                              )}
                              Acknowledged: {ackStatus.label}
                            </span>
                          )}
                        </div>
                      </div>

                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button
                            variant="ghost"
                            size="icon"
                            data-testid={`button-policy-menu-${policy.id}`}
                          >
                            <MoreHorizontal className="h-4 w-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem asChild>
                            <Link href={`/policies/${policy.id}`}>
                              <Eye className="mr-2 h-4 w-4" />
                              View Policy
                            </Link>
                          </DropdownMenuItem>
                          <DropdownMenuItem asChild>
                            <Link href={`/policies/${policy.id}/edit`}>Edit</Link>
                          </DropdownMenuItem>
                          <DropdownMenuSeparator />
                          <DropdownMenuItem asChild>
                            <Link href={`/policies/${policy.id}/acknowledgments`}>
                              View Acknowledgments
                            </Link>
                          </DropdownMenuItem>
                          <DropdownMenuItem>
                            <Download className="mr-2 h-4 w-4" />
                            Export PDF
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="text-center py-12">
              <FileText className="h-12 w-12 mx-auto text-muted-foreground/50 mb-4" />
              <h3 className="text-lg font-medium mb-2">No policies found</h3>
              <p className="text-sm text-muted-foreground mb-4">
                {search || categoryFilter !== "all"
                  ? "Try adjusting your filters"
                  : "Get started by adding your first policy"}
              </p>
              {!search && categoryFilter === "all" && (
                <Button asChild data-testid="button-add-first-policy">
                  <Link href="/policies/new">
                    <Plus className="mr-2 h-4 w-4" />
                    Add Policy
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
