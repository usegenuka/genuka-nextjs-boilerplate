import { NextRequest, NextResponse } from "next/server";
import { readSignedWebhook } from "@/lib/webhook";

export async function POST(request: NextRequest) {
  try {
    const webhook = readSignedWebhook(await request.text());

    if (!webhook) {
      return NextResponse.json({ error: "Invalid signature" }, { status: 401 });
    }

    // The content holds customer data: log what it is about, not what it says.
    console.log("Webhook received:", webhook.type, webhook.company_id);

    // TODO: Process webhook events based on webhook.type
    // Example: order.created, payment.completed, etc.

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Webhook error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
