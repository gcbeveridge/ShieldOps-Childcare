import { useState } from "react";
import { Link } from "wouter";
import { useQuery } from "@tanstack/react-query";
import {
  Users,
  Search,
  Plus,
  MoreHorizontal,
  Phone,
  Mail,
  Star,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Skeleton } from "@/components/ui/skeleton";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import type { Guardian } from "@shared/schema";

interface GuardianWithChildren extends Guardian {
  childrenNames?: string[];
}

export default function GuardiansPage() {
  const [search, setSearch] = useState("");

  const { data: guardians, isLoading } = useQuery<GuardianWithChildren[]>({
    queryKey: ["/api/guardians"],
  });

  const filteredGuardians = guardians?.filter((guardian) =>
    `${guardian.firstName} ${guardian.lastName}`.toLowerCase().includes(search.toLowerCase()) ||
    guardian.email?.toLowerCase().includes(search.toLowerCase())
  );

  const getInitials = (firstName: string, lastName: string) => {
    return `${firstName.charAt(0)}${lastName.charAt(0)}`.toUpperCase();
  };

  const contactMethodLabels = {
    email: "Email",
    phone: "Phone",
    sms: "SMS",
    in_person: "In Person",
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-semibold" data-testid="text-guardians-title">Guardians</h1>
          <p className="text-muted-foreground">Manage parents and authorized caregivers.</p>
        </div>
        <Button asChild data-testid="button-add-guardian">
          <Link href="/guardians/new">
            <Plus className="mr-2 h-4 w-4" />
            Add Guardian
          </Link>
        </Button>
      </div>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between gap-4">
          <CardTitle className="text-base">All Guardians</CardTitle>
          <div className="relative w-full max-w-sm">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search guardians..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9"
              data-testid="input-search-guardians"
            />
          </div>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="space-y-4">
              {[1, 2, 3, 4, 5].map((i) => (
                <div key={i} className="flex items-center gap-4">
                  <Skeleton className="h-10 w-10 rounded-full" />
                  <div className="flex-1 space-y-2">
                    <Skeleton className="h-4 w-1/4" />
                    <Skeleton className="h-3 w-1/3" />
                  </div>
                </div>
              ))}
            </div>
          ) : filteredGuardians && filteredGuardians.length > 0 ? (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Guardian</TableHead>
                  <TableHead>Contact</TableHead>
                  <TableHead>Relationship</TableHead>
                  <TableHead>Children</TableHead>
                  <TableHead>Preferred Contact</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredGuardians.map((guardian) => (
                  <TableRow key={guardian.id} data-testid={`row-guardian-${guardian.id}`}>
                    <TableCell>
                      <div className="flex items-center gap-3">
                        <Avatar>
                          <AvatarFallback className="bg-primary/10 text-primary">
                            {getInitials(guardian.firstName, guardian.lastName)}
                          </AvatarFallback>
                        </Avatar>
                        <div>
                          <div className="font-medium flex items-center gap-2">
                            {guardian.firstName} {guardian.lastName}
                            {guardian.isPrimary && (
                              <Star className="h-3 w-3 text-amber-500 fill-amber-500" />
                            )}
                          </div>
                          {guardian.canPickup && (
                            <Badge variant="secondary" className="text-xs">
                              Authorized Pickup
                            </Badge>
                          )}
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="space-y-1">
                        {guardian.email && (
                          <div className="flex items-center gap-1 text-sm">
                            <Mail className="h-3 w-3 text-muted-foreground" />
                            <span className="truncate max-w-[200px]">{guardian.email}</span>
                          </div>
                        )}
                        {guardian.phone && (
                          <div className="flex items-center gap-1 text-sm">
                            <Phone className="h-3 w-3 text-muted-foreground" />
                            {guardian.phone}
                          </div>
                        )}
                      </div>
                    </TableCell>
                    <TableCell>
                      <span className="capitalize">{guardian.relationship}</span>
                    </TableCell>
                    <TableCell>
                      {guardian.childrenNames && guardian.childrenNames.length > 0 ? (
                        <div className="flex flex-wrap gap-1">
                          {guardian.childrenNames.map((name) => (
                            <Badge key={name} variant="outline" className="text-xs">
                              {name}
                            </Badge>
                          ))}
                        </div>
                      ) : (
                        <span className="text-muted-foreground text-sm">None linked</span>
                      )}
                    </TableCell>
                    <TableCell>
                      <Badge variant="secondary">
                        {contactMethodLabels[guardian.preferredContactMethod as keyof typeof contactMethodLabels] || "Email"}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="icon" data-testid={`button-guardian-menu-${guardian.id}`}>
                            <MoreHorizontal className="h-4 w-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem asChild>
                            <Link href={`/guardians/${guardian.id}`}>View Details</Link>
                          </DropdownMenuItem>
                          <DropdownMenuItem asChild>
                            <Link href={`/guardians/${guardian.id}/edit`}>Edit</Link>
                          </DropdownMenuItem>
                          <DropdownMenuItem>Link to Child</DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          ) : (
            <div className="text-center py-12">
              <Users className="h-12 w-12 mx-auto text-muted-foreground/50 mb-4" />
              <h3 className="text-lg font-medium mb-2">No guardians found</h3>
              <p className="text-sm text-muted-foreground mb-4">
                {search
                  ? "Try adjusting your search terms"
                  : "Get started by adding your first guardian"}
              </p>
              {!search && (
                <Button asChild data-testid="button-add-first-guardian">
                  <Link href="/guardians/new">
                    <Plus className="mr-2 h-4 w-4" />
                    Add Guardian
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
