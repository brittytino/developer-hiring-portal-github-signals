"use client";

import { useState } from "react";
import { Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { useRouter } from "next/navigation";

const tiers = [
  {
    name: "Starter",
    id: "tier-starter",
    href: "#",
    priceMonthly: "Free",
    description: "Perfect for trying out the platform and posting a single job.",
    features: [
      "Post 1 active job for 14 days",
      "View applicants for your job",
      "Basic company profile",
    ],
    buttonText: "Get started for free",
    priceId: "", // Free tier doesn't need a Stripe Price ID
  },
  {
    name: "Pro",
    id: "tier-pro",
    href: "#",
    priceMonthly: "$49",
    description: "Best for growing companies that are actively hiring.",
    features: [
      "Post up to 3 active jobs",
      "Jobs stay live for 30 days",
      "Access to basic ATS features",
      "Priority support",
    ],
    buttonText: "Subscribe to Pro",
    priceId: "price_PRO_ID_HERE", // Should be replaced with actual env var or ID
  },
  {
    name: "Scale / Enterprise",
    id: "tier-enterprise",
    href: "#",
    priceMonthly: "$199",
    description: "For teams needing maximum reach and passive sourcing.",
    features: [
      "Unlimited job postings",
      "Featured Jobs (pinned to top)",
      "Search entire Candidate Database",
      "Advanced applicant tracking tools",
    ],
    buttonText: "Contact sales",
    priceId: "price_ENTERPRISE_ID_HERE",
  },
];

export default function PricingPage() {
  const [isLoading, setIsLoading] = useState<string | null>(null);
  const router = useRouter();

  const handleCheckout = async (priceId: string, tierName: string) => {
    if (!priceId) {
      router.push("/login"); // Or wherever free users should go
      return;
    }

    try {
      setIsLoading(tierName);
      const res = await fetch("/api/stripe/checkout", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ priceId }),
      });

      if (!res.ok) {
        throw new Error("Something went wrong");
      }

      const data = await res.json();
      window.location.href = data.url;
    } catch (error) {
      toast.error("Failed to start checkout. Please try again.");
    } finally {
      setIsLoading(null);
    }
  };

  return (
    <div className="bg-background py-24 sm:py-32">
      <div className="mx-auto max-w-7xl px-6 lg:px-8">
        <div className="mx-auto max-w-4xl text-center">
          <h2 className="text-base font-semibold leading-7 text-primary">Pricing</h2>
          <p className="mt-2 text-4xl font-bold tracking-tight sm:text-5xl">
            Pricing plans for teams of all sizes
          </p>
        </div>
        <p className="mx-auto mt-6 max-w-2xl text-center text-lg leading-8 text-muted-foreground">
          Choose an affordable plan that's packed with the best features for engaging your audience, creating customer loyalty, and driving sales.
        </p>
        <div className="isolate mx-auto mt-16 grid max-w-md grid-cols-1 gap-y-8 sm:mt-20 lg:mx-0 lg:max-w-none lg:grid-cols-3 lg:gap-x-8 lg:gap-y-0">
          {tiers.map((tier) => (
            <div
              key={tier.id}
              className={`rounded-3xl p-8 ring-1 ring-border xl:p-10 ${
                tier.name === "Pro" ? "bg-[var(--muted-2)] ring-2 ring-primary" : ""
              }`}
            >
              <h3
                id={tier.id}
                className={`text-lg font-semibold leading-8 ${
                  tier.name === "Pro" ? "text-primary" : ""
                }`}
              >
                {tier.name}
              </h3>
              <p className="mt-4 text-sm leading-6 text-muted-foreground">
                {tier.description}
              </p>
              <p className="mt-6 flex items-baseline gap-x-1">
                <span className="text-4xl font-bold tracking-tight">{tier.priceMonthly}</span>
                {tier.priceMonthly !== "Free" && <span className="text-sm font-semibold leading-6 text-muted-foreground">/month</span>}
              </p>
              <Button
                variant={tier.name === "Pro" ? "default" : "outline"}
                className="mt-6 w-full"
                onClick={() => handleCheckout(tier.priceId, tier.name)}
                disabled={isLoading === tier.name}
              >
                {isLoading === tier.name ? "Loading..." : tier.buttonText}
              </Button>
              <ul
                role="list"
                className="mt-8 space-y-3 text-sm leading-6 text-muted-foreground"
              >
                {tier.features.map((feature) => (
                  <li key={feature} className="flex gap-x-3">
                    <Check className="h-6 w-5 flex-none text-primary" aria-hidden="true" />
                    {feature}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
