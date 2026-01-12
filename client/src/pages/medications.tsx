import { useState } from "react";
import { Link } from "wouter";
import { useQuery } from "@tanstack/react-query";
import {
  Pill,
  Search,
  Plus,
  MoreHorizontal,
  Clock,
  Calendar,
  AlertTriangle,
  Snowflake,
  CheckCircle,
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
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import type { Medication } from "@shared/schema";

interface MedicationWithChild extends Medication {
  childName?: string;
}

const frequencyLabels = {
  as_needed: "As Needed",
  once_daily: "Once Daily",
  twice_daily: "Twice Daily",
  three_times_daily: "3x Daily",
  four_times_daily: "4x Daily",
  with_meals: "With Meals",
};

export default function MedicationsPage() {
  const [search, setSearch] = useState("");

  const { data: medications, isLoading } = useQuery<MedicationWithChild[]>({
    queryKey: ["/api/medications"],
  });

  const filteredMedications = medications?.filter(
    (med) =>
      med.name.toLowerCase().includes(search.toLowerCase()) ||
      med.childName?.toLowerCase().includes(search.toLowerCase())
  );

  const activeMedications = filteredMedications?.filter((m) => m.isActive);
  const inactiveMedications = filteredMedications?.filter((m) => !m.isActive);

  const formatDate = (date: Date | string | null) => {
    if (!date) return "—";
    return new Date(date).toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  };

  const isExpiringSoon = (endDate: Date | string | null) => {
    if (!endDate) return false;
    const end = new Date(endDate);
    const now = new Date();
    const daysUntilEnd = Math.ceil((end.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
    return daysUntilEnd <= 7 && daysUntilEnd > 0;
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-semibold" data-testid="text-medications-title">
            Medications
          </h1>
          <p className="text-muted-foreground">
            Manage medication authorizations and administration logs.
          </p>
        </div>
        <Button asChild data-testid="button-add-medication">
          <Link href="/medications/new">
            <Plus className="mr-2 h-4 w-4" />
            Add Medication
          </Link>
        </Button>
      </div>

      <div className="grid md:grid-cols-3 gap-4">
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Active Medications</p>
                <p className="text-2xl font-semibold">{activeMedications?.length ?? 0}</p>
              </div>
              <div className="h-10 w-10 rounded-lg bg-green-500/10 flex items-center justify-center">
                <Pill className="h-5 w-5 text-green-600" />
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Expiring Soon</p>
                <p className="text-2xl font-semibold">
                  {activeMedications?.filter((m) => isExpiringSoon(m.endDate)).length ?? 0}
                </p>
              </div>
              <div className="h-10 w-10 rounded-lg bg-amber-500/10 flex items-center justify-center">
                <AlertTriangle className="h-5 w-5 text-amber-600" />
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Requiring Refrigeration</p>
                <p className="text-2xl font-semibold">
                  {activeMedications?.filter((m) => m.requiresRefrigeration).length ?? 0}
                </p>
              </div>
              <div className="h-10 w-10 rounded-lg bg-blue-500/10 flex items-center justify-center">
                <Snowflake className="h-5 w-5 text-blue-600" />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between gap-4">
          <CardTitle className="text-base">All Medications</CardTitle>
          <div className="relative w-full max-w-sm">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search medications..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9"
              data-testid="input-search-medications"
            />
          </div>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="space-y-4">
              {[1, 2, 3, 4].map((i) => (
                <div key={i} className="flex items-center gap-4">
                  <Skeleton className="h-10 w-10 rounded" />
                  <div className="flex-1 space-y-2">
                    <Skeleton className="h-4 w-1/3" />
                    <Skeleton className="h-3 w-1/2" />
                  </div>
                </div>
              ))}
            </div>
          ) : filteredMedications && filteredMedications.length > 0 ? (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Medication</TableHead>
                  <TableHead>Child</TableHead>
                  <TableHead>Dosage & Frequency</TableHead>
                  <TableHead>Duration</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredMedications.map((medication) => (
                  <TableRow key={medication.id} data-testid={`row-medication-${medication.id}`}>
                    <TableCell>
                      <div className="flex items-center gap-3">
                        <div className="h-10 w-10 rounded-lg bg-primary/10 flex items-center justify-center">
                          <Pill className="h-5 w-5 text-primary" />
                        </div>
                        <div>
                          <div className="font-medium flex items-center gap-2">
                            {medication.name}
                            {medication.requiresRefrigeration && (
                              <Snowflake className="h-3 w-3 text-blue-500" />
                            )}
                          </div>
                          {medication.prescribedBy && (
                            <div className="text-xs text-muted-foreground">
                              Prescribed by: {medication.prescribedBy}
                            </div>
                          )}
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>{medication.childName || "—"}</TableCell>
                    <TableCell>
                      <div>
                        <div className="font-medium">{medication.dosage}</div>
                        <div className="text-xs text-muted-foreground">
                          {frequencyLabels[medication.frequency as keyof typeof frequencyLabels]}
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-1 text-sm">
                        <Calendar className="h-3 w-3 text-muted-foreground" />
                        <span>
                          {formatDate(medication.startDate)}
                          {medication.endDate && ` - ${formatDate(medication.endDate)}`}
                        </span>
                      </div>
                      {isExpiringSoon(medication.endDate) && (
                        <Badge variant="destructive" className="mt-1 text-xs">
                          Expiring Soon
                        </Badge>
                      )}
                    </TableCell>
                    <TableCell>
                      <div className="space-y-1">
                        <Badge variant={medication.isActive ? "default" : "secondary"}>
                          {medication.isActive ? "Active" : "Inactive"}
                        </Badge>
                        {medication.parentConsentDate && (
                          <div className="flex items-center gap-1 text-xs text-green-600">
                            <CheckCircle className="h-3 w-3" />
                            Consent obtained
                          </div>
                        )}
                      </div>
                    </TableCell>
                    <TableCell className="text-right">
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button
                            variant="ghost"
                            size="icon"
                            data-testid={`button-medication-menu-${medication.id}`}
                          >
                            <MoreHorizontal className="h-4 w-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem asChild>
                            <Link href={`/medications/${medication.id}`}>View Details</Link>
                          </DropdownMenuItem>
                          <DropdownMenuItem asChild>
                            <Link href={`/medications/${medication.id}/edit`}>Edit</Link>
                          </DropdownMenuItem>
                          <DropdownMenuSeparator />
                          <DropdownMenuItem asChild>
                            <Link href={`/medications/${medication.id}/log`}>
                              <Clock className="mr-2 h-4 w-4" />
                              Log Administration
                            </Link>
                          </DropdownMenuItem>
                          <DropdownMenuItem asChild>
                            <Link href={`/medications/${medication.id}/history`}>
                              View History
                            </Link>
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          ) : (
            <div className="text-center py-12">
              <Pill className="h-12 w-12 mx-auto text-muted-foreground/50 mb-4" />
              <h3 className="text-lg font-medium mb-2">No medications found</h3>
              <p className="text-sm text-muted-foreground mb-4">
                {search
                  ? "Try adjusting your search terms"
                  : "No medication authorizations have been added yet"}
              </p>
              {!search && (
                <Button asChild data-testid="button-add-first-medication">
                  <Link href="/medications/new">
                    <Plus className="mr-2 h-4 w-4" />
                    Add Medication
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
