import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { stripe } from "@/lib/stripe";
import { env } from "@/env";
import { db } from "@/lib/db";

export async function POST(req: Request) {
  try {
    if (!env.STRIPE_SECRET_KEY) {
      return NextResponse.json(
        { error: "Stripe payments are not configured yet" },
        { status: 503 }
      );
    }

    const session = await auth();
    if (!session?.user?.id || !session.user.email) {
      return new NextResponse("Unauthorized", { status: 401 });
    }

    const { priceId } = await req.json();

    if (!priceId) {
      return new NextResponse("Missing priceId", { status: 400 });
    }

    const userSubscription = await db.userSubscription.findUnique({
      where: {
        userId: session.user.id,
      },
    });

    if (userSubscription && userSubscription.stripeCustomerId) {
      // Create billing portal session if user already has a subscription
      const stripeSession = await stripe.billingPortal.sessions.create({
        customer: userSubscription.stripeCustomerId,
        return_url: `${env.NEXT_PUBLIC_APP_URL}/settings`,
      });

      return NextResponse.json({ url: stripeSession.url });
    }

    // Create a new checkout session
    const stripeSession = await stripe.checkout.sessions.create({
      success_url: `${env.NEXT_PUBLIC_APP_URL}/settings?success=true`,
      cancel_url: `${env.NEXT_PUBLIC_APP_URL}/pricing?canceled=true`,
      payment_method_types: ["card"],
      mode: "subscription",
      billing_address_collection: "auto",
      customer_email: session.user.email,
      line_items: [
        {
          price: priceId,
          quantity: 1,
        },
      ],
      metadata: {
        userId: session.user.id,
      },
    });

    return NextResponse.json({ url: stripeSession.url });
  } catch (error) {
    console.error("[STRIPE_CHECKOUT]", error);
    return new NextResponse("Internal error", { status: 500 });
  }
}
