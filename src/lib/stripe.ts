import Stripe from "stripe";
import { env } from "@/env";

export const stripe = new Stripe(
  env.STRIPE_SECRET_KEY || "sk_test_build_placeholder_key_000000000000000000000000",
  {
    apiVersion: "2026-06-24.dahlia" as any,
    typescript: true,
  }
);
