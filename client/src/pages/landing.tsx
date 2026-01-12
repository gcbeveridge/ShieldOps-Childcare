import { Shield, CheckCircle, Users, FileText, ShieldAlert, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

const features = [
  {
    icon: ShieldAlert,
    title: "Incident Management",
    description: "Comprehensive incident tracking with parent notification and acknowledgment workflows.",
  },
  {
    icon: Users,
    title: "Multi-Tenant Architecture",
    description: "Manage multiple sites across your organization with role-based access control.",
  },
  {
    icon: FileText,
    title: "Policy Compliance",
    description: "Versioned policies with acknowledgment tracking and state-specific regulations.",
  },
];

const benefits = [
  "Immutable audit trail for all critical actions",
  "Parent acknowledgment with exportable records",
  "Medication management with consent tracking",
  "Role-based access: Corporate to Staff levels",
  "Designed for multi-state expansion",
  "HIPAA-ready data architecture",
];

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-background">
      <header className="fixed top-0 left-0 right-0 z-50 border-b bg-background/80 backdrop-blur-sm">
        <div className="container mx-auto flex h-16 items-center justify-between px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary">
              <Shield className="h-6 w-6 text-primary-foreground" />
            </div>
            <div>
              <span className="text-lg font-semibold">ShieldOps</span>
              <span className="text-muted-foreground ml-1 text-sm">Children</span>
            </div>
          </div>
          <div className="flex items-center gap-4">
            <a
              href="/api/login"
              className="text-sm font-medium text-muted-foreground hover:text-foreground transition-colors"
              data-testid="link-login"
            >
              Sign in
            </a>
            <Button asChild data-testid="button-get-started">
              <a href="/api/login">
                Get Started
                <ArrowRight className="ml-2 h-4 w-4" />
              </a>
            </Button>
          </div>
        </div>
      </header>

      <main>
        <section className="pt-32 pb-20 px-6">
          <div className="container mx-auto max-w-6xl">
            <div className="grid lg:grid-cols-2 gap-12 items-center">
              <div className="space-y-8">
                <div className="space-y-4">
                  <h1 className="text-4xl md:text-5xl font-semibold leading-tight tracking-tight font-serif">
                    Safety & Compliance for
                    <span className="text-primary block">Childcare Organizations</span>
                  </h1>
                  <p className="text-lg text-muted-foreground leading-relaxed max-w-lg">
                    Enterprise-grade incident management, parent communication, and regulatory compliance — designed for directors under pressure.
                  </p>
                </div>

                <div className="flex flex-col sm:flex-row gap-4">
                  <Button size="lg" asChild data-testid="button-hero-get-started">
                    <a href="/api/login">
                      Start Free Trial
                      <ArrowRight className="ml-2 h-4 w-4" />
                    </a>
                  </Button>
                  <Button size="lg" variant="outline" data-testid="button-view-demo">
                    View Demo
                  </Button>
                </div>

                <div className="flex items-center gap-6 text-sm text-muted-foreground">
                  <div className="flex items-center gap-2">
                    <CheckCircle className="h-4 w-4 text-green-600" />
                    <span>Free forever plan</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <CheckCircle className="h-4 w-4 text-green-600" />
                    <span>No credit card required</span>
                  </div>
                </div>
              </div>

              <div className="relative">
                <div className="absolute inset-0 bg-gradient-to-tr from-primary/20 to-transparent rounded-2xl blur-3xl" />
                <Card className="relative overflow-hidden">
                  <CardContent className="p-8 space-y-6">
                    <div className="flex items-center gap-3 pb-4 border-b">
                      <div className="h-3 w-3 rounded-full bg-red-400" />
                      <div className="h-3 w-3 rounded-full bg-yellow-400" />
                      <div className="h-3 w-3 rounded-full bg-green-400" />
                    </div>
                    
                    <div className="space-y-4">
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-medium">Today's Overview</span>
                        <span className="text-xs text-muted-foreground">Sunny Valley Childcare</span>
                      </div>
                      
                      <div className="grid grid-cols-3 gap-4">
                        <div className="bg-muted/50 rounded-lg p-4 text-center">
                          <div className="text-2xl font-semibold">24</div>
                          <div className="text-xs text-muted-foreground">Children</div>
                        </div>
                        <div className="bg-amber-500/10 rounded-lg p-4 text-center">
                          <div className="text-2xl font-semibold text-amber-600">2</div>
                          <div className="text-xs text-muted-foreground">Pending</div>
                        </div>
                        <div className="bg-green-500/10 rounded-lg p-4 text-center">
                          <div className="text-2xl font-semibold text-green-600">98%</div>
                          <div className="text-xs text-muted-foreground">Compliance</div>
                        </div>
                      </div>

                      <div className="space-y-2">
                        <div className="flex items-center gap-3 bg-muted/30 rounded-lg p-3">
                          <div className="h-8 w-8 rounded-full bg-primary/10 flex items-center justify-center">
                            <ShieldAlert className="h-4 w-4 text-primary" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="text-sm font-medium truncate">Minor incident reported</div>
                            <div className="text-xs text-muted-foreground">Parent notified • Awaiting acknowledgment</div>
                          </div>
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </div>
            </div>
          </div>
        </section>

        <section className="py-20 px-6 bg-muted/30">
          <div className="container mx-auto max-w-6xl">
            <div className="text-center mb-12">
              <h2 className="text-3xl font-semibold mb-4">Everything You Need for Childcare Safety</h2>
              <p className="text-muted-foreground max-w-2xl mx-auto">
                Built specifically for childcare franchise organizations, with features designed to reduce stress and ensure compliance.
              </p>
            </div>

            <div className="grid md:grid-cols-3 gap-6">
              {features.map((feature) => (
                <Card key={feature.title} className="hover-elevate transition-all duration-200">
                  <CardContent className="p-6 space-y-4">
                    <div className="h-12 w-12 rounded-lg bg-primary/10 flex items-center justify-center">
                      <feature.icon className="h-6 w-6 text-primary" />
                    </div>
                    <h3 className="text-lg font-semibold">{feature.title}</h3>
                    <p className="text-sm text-muted-foreground leading-relaxed">
                      {feature.description}
                    </p>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        </section>

        <section className="py-20 px-6">
          <div className="container mx-auto max-w-6xl">
            <div className="grid lg:grid-cols-2 gap-12 items-center">
              <div>
                <h2 className="text-3xl font-semibold mb-6">
                  Built for Enterprise Childcare
                </h2>
                <p className="text-muted-foreground mb-8">
                  ShieldOps-Children is designed from the ground up for multi-site childcare organizations that need reliable, auditable safety management.
                </p>
                <ul className="space-y-3">
                  {benefits.map((benefit) => (
                    <li key={benefit} className="flex items-center gap-3">
                      <CheckCircle className="h-5 w-5 text-green-600 flex-shrink-0" />
                      <span className="text-sm">{benefit}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="bg-gradient-to-br from-primary/5 to-primary/10 rounded-2xl p-8">
                <div className="bg-card rounded-xl p-6 shadow-sm space-y-4">
                  <div className="text-sm font-medium text-muted-foreground">Authority Hierarchy</div>
                  <div className="space-y-3">
                    <div className="flex items-center gap-3">
                      <div className="h-8 w-8 rounded-full bg-primary flex items-center justify-center text-primary-foreground text-sm font-medium">1</div>
                      <span className="font-medium">Corporate Policy</span>
                    </div>
                    <div className="ml-4 border-l-2 border-muted h-4" />
                    <div className="flex items-center gap-3">
                      <div className="h-8 w-8 rounded-full bg-primary/80 flex items-center justify-center text-primary-foreground text-sm font-medium">2</div>
                      <span className="font-medium">State Regulation</span>
                    </div>
                    <div className="ml-4 border-l-2 border-muted h-4" />
                    <div className="flex items-center gap-3">
                      <div className="h-8 w-8 rounded-full bg-primary/60 flex items-center justify-center text-primary-foreground text-sm font-medium">3</div>
                      <span className="font-medium">Best Practice</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="py-20 px-6 bg-primary text-primary-foreground">
          <div className="container mx-auto max-w-4xl text-center">
            <h2 className="text-3xl font-semibold mb-4">
              Ready to Transform Your Safety Management?
            </h2>
            <p className="text-primary-foreground/80 mb-8 max-w-2xl mx-auto">
              Join leading childcare organizations in building a culture of safety and compliance.
            </p>
            <Button size="lg" variant="secondary" asChild data-testid="button-cta-get-started">
              <a href="/api/login">
                Get Started Today
                <ArrowRight className="ml-2 h-4 w-4" />
              </a>
            </Button>
          </div>
        </section>
      </main>

      <footer className="border-t py-8 px-6">
        <div className="container mx-auto max-w-6xl flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <Shield className="h-5 w-5 text-primary" />
            <span className="text-sm font-medium">ShieldOps-Children</span>
          </div>
          <p className="text-sm text-muted-foreground">
            2026 ShieldOps. All rights reserved.
          </p>
        </div>
      </footer>
    </div>
  );
}
