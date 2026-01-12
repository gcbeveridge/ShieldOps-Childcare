import { useLocation, useParams, useSearch } from "wouter";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { ArrowLeft, Save, Loader2, AlertTriangle } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Alert, AlertDescription } from "@/components/ui/alert";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
  FormDescription,
} from "@/components/ui/form";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import type { Incident, Child, Site } from "@shared/schema";

const incidentFormSchema = z.object({
  siteId: z.string().min(1, "Site is required"),
  childId: z.string().min(1, "Child is required"),
  incidentType: z.enum(["injury", "behavior", "illness", "near_miss", "other"]),
  severity: z.enum(["minor", "moderate", "severe", "critical"]),
  occurredAt: z.string().min(1, "Date and time is required"),
  location: z.string().optional(),
  description: z.string().min(10, "Description must be at least 10 characters"),
  actionsTaken: z.string().optional(),
  witnessNames: z.string().optional(),
  requiresParentNotification: z.boolean().default(true),
  internalNotes: z.string().optional(),
});

type IncidentFormData = z.infer<typeof incidentFormSchema>;

export default function IncidentFormPage() {
  const { id } = useParams<{ id: string }>();
  const searchString = useSearch();
  const urlParams = new URLSearchParams(searchString);
  const preselectedChildId = urlParams.get("childId");
  const [, navigate] = useLocation();
  const { toast } = useToast();
  const isEditing = !!id && id !== "new";

  const { data: sites } = useQuery<Site[]>({
    queryKey: ["/api/sites"],
  });

  const { data: children } = useQuery<Child[]>({
    queryKey: ["/api/children"],
  });

  const { data: incident, isLoading: incidentLoading } = useQuery<Incident>({
    queryKey: ["/api/incidents", id],
    enabled: isEditing,
  });

  const getNow = () => {
    const now = new Date();
    now.setMinutes(now.getMinutes() - now.getTimezoneOffset());
    return now.toISOString().slice(0, 16);
  };

  const form = useForm<IncidentFormData>({
    resolver: zodResolver(incidentFormSchema),
    defaultValues: {
      siteId: "",
      childId: preselectedChildId || "",
      incidentType: "injury",
      severity: "minor",
      occurredAt: getNow(),
      location: "",
      description: "",
      actionsTaken: "",
      witnessNames: "",
      requiresParentNotification: true,
      internalNotes: "",
    },
    values: incident
      ? {
          siteId: incident.siteId,
          childId: incident.childId,
          incidentType: incident.incidentType as any,
          severity: incident.severity as any,
          occurredAt: new Date(incident.occurredAt).toISOString().slice(0, 16),
          location: incident.location || "",
          description: incident.description,
          actionsTaken: incident.actionsTaken || "",
          witnessNames: incident.witnessNames || "",
          requiresParentNotification: incident.requiresParentNotification ?? true,
          internalNotes: incident.internalNotes || "",
        }
      : undefined,
  });

  const selectedSiteId = form.watch("siteId");
  const filteredChildren = children?.filter((c) => c.siteId === selectedSiteId);

  const createMutation = useMutation({
    mutationFn: async (data: IncidentFormData) => {
      const payload = {
        ...data,
        occurredAt: new Date(data.occurredAt).toISOString(),
      };
      return apiRequest("POST", "/api/incidents", payload);
    },
    onSuccess: () => {
      toast({ title: "Success", description: "Incident reported successfully" });
      queryClient.invalidateQueries({ queryKey: ["/api/incidents"] });
      navigate("/incidents");
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: error.message || "Failed to report incident",
        variant: "destructive",
      });
    },
  });

  const updateMutation = useMutation({
    mutationFn: async (data: IncidentFormData) => {
      const payload = {
        ...data,
        occurredAt: new Date(data.occurredAt).toISOString(),
      };
      return apiRequest("PATCH", `/api/incidents/${id}`, payload);
    },
    onSuccess: () => {
      toast({ title: "Success", description: "Incident updated successfully" });
      queryClient.invalidateQueries({ queryKey: ["/api/incidents"] });
      navigate("/incidents");
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: error.message || "Failed to update incident",
        variant: "destructive",
      });
    },
  });

  const onSubmit = (data: IncidentFormData) => {
    if (isEditing) {
      updateMutation.mutate(data);
    } else {
      createMutation.mutate(data);
    }
  };

  const isPending = createMutation.isPending || updateMutation.isPending;
  const severity = form.watch("severity");

  if (isEditing && incidentLoading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-2xl">
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="icon" onClick={() => navigate("/incidents")} data-testid="button-back">
          <ArrowLeft className="h-4 w-4" />
        </Button>
        <div>
          <h1 className="text-3xl font-semibold" data-testid="text-form-title">
            {isEditing ? "Edit Incident" : "Report Incident"}
          </h1>
          <p className="text-muted-foreground">
            {isEditing ? "Update incident details" : "Document a safety incident"}
          </p>
        </div>
      </div>

      {severity === "critical" && (
        <Alert variant="destructive">
          <AlertTriangle className="h-4 w-4" />
          <AlertDescription>
            Critical incidents require immediate supervisor notification and may trigger regulatory reporting requirements.
          </AlertDescription>
        </Alert>
      )}

      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Incident Details</CardTitle>
              <CardDescription>When, where, and who was involved</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="siteId"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Site *</FormLabel>
                      <Select onValueChange={field.onChange} value={field.value}>
                        <FormControl>
                          <SelectTrigger data-testid="select-site">
                            <SelectValue placeholder="Select site" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {sites?.map((site) => (
                            <SelectItem key={site.id} value={site.id}>
                              {site.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="childId"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Child *</FormLabel>
                      <Select onValueChange={field.onChange} value={field.value} disabled={!selectedSiteId}>
                        <FormControl>
                          <SelectTrigger data-testid="select-child">
                            <SelectValue placeholder={selectedSiteId ? "Select child" : "Select site first"} />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {filteredChildren?.map((child) => (
                            <SelectItem key={child.id} value={child.id}>
                              {child.firstName} {child.lastName}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="incidentType"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Incident Type *</FormLabel>
                      <Select onValueChange={field.onChange} value={field.value}>
                        <FormControl>
                          <SelectTrigger data-testid="select-type">
                            <SelectValue />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="injury">Injury</SelectItem>
                          <SelectItem value="behavior">Behavior</SelectItem>
                          <SelectItem value="illness">Illness</SelectItem>
                          <SelectItem value="near_miss">Near Miss</SelectItem>
                          <SelectItem value="other">Other</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="severity"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Severity *</FormLabel>
                      <Select onValueChange={field.onChange} value={field.value}>
                        <FormControl>
                          <SelectTrigger data-testid="select-severity">
                            <SelectValue />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="minor">Minor</SelectItem>
                          <SelectItem value="moderate">Moderate</SelectItem>
                          <SelectItem value="severe">Severe</SelectItem>
                          <SelectItem value="critical">Critical</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="occurredAt"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Date & Time *</FormLabel>
                      <FormControl>
                        <Input type="datetime-local" {...field} data-testid="input-occurred-at" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="location"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Location</FormLabel>
                      <FormControl>
                        <Input placeholder="Playground, Classroom A, etc." {...field} data-testid="input-location" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Description</CardTitle>
              <CardDescription>Detailed account of what happened</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <FormField
                control={form.control}
                name="description"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>What Happened *</FormLabel>
                    <FormControl>
                      <Textarea
                        placeholder="Describe the incident in detail..."
                        className="min-h-32"
                        {...field}
                        data-testid="input-description"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="actionsTaken"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Actions Taken</FormLabel>
                    <FormControl>
                      <Textarea
                        placeholder="What was done in response..."
                        className="min-h-24"
                        {...field}
                        data-testid="input-actions"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="witnessNames"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Witnesses</FormLabel>
                    <FormControl>
                      <Input placeholder="Names of any witnesses" {...field} data-testid="input-witnesses" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Internal Notes</CardTitle>
              <CardDescription>
                Notes for staff only — not shared with parents
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <FormField
                control={form.control}
                name="internalNotes"
                render={({ field }) => (
                  <FormItem>
                    <FormControl>
                      <Textarea
                        placeholder="Internal observations, follow-up actions, corrective measures..."
                        className="min-h-24"
                        {...field}
                        data-testid="input-internal-notes"
                      />
                    </FormControl>
                    <FormDescription>
                      These notes and any corrective actions are never visible to parents.
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="requiresParentNotification"
                render={({ field }) => (
                  <FormItem className="flex items-center justify-between rounded-lg border p-4">
                    <div>
                      <FormLabel className="font-medium">Notify Parents</FormLabel>
                      <FormDescription>
                        Send notification to child's guardians about this incident
                      </FormDescription>
                    </div>
                    <FormControl>
                      <Switch
                        checked={field.value}
                        onCheckedChange={field.onChange}
                        data-testid="switch-notify-parents"
                      />
                    </FormControl>
                  </FormItem>
                )}
              />
            </CardContent>
          </Card>

          <div className="flex justify-end gap-4">
            <Button
              type="button"
              variant="outline"
              onClick={() => navigate("/incidents")}
              data-testid="button-cancel"
            >
              Cancel
            </Button>
            <Button type="submit" disabled={isPending} data-testid="button-submit">
              {isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              <Save className="mr-2 h-4 w-4" />
              {isEditing ? "Update Incident" : "Report Incident"}
            </Button>
          </div>
        </form>
      </Form>
    </div>
  );
}
