// ============================================================================
// RE:MK v44.0 — Supabase Edge Function: revenuecat-webhook
// Deployment: supabase functions deploy revenuecat-webhook --no-verify-jwt
// Secrets:    REVENUECAT_WEBHOOK_SECRET, SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY
// ============================================================================
import { serve } from "https://deno.land/std@0.224.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.4";

const ACTIVE_EVENTS = new Set([
  "INITIAL_PURCHASE",
  "RENEWAL",
  "PRODUCT_CHANGE",
  "UNCANCELLATION",
  "NON_RENEWING_PURCHASE"
]);

function mapProductToPlan(productId: string) {
  const low = String(productId || "").toLowerCase();
  if (low.includes("club") || low.includes("studio")) {
    return { planCode: "club_b2b", baseSeats: 25 };
  }
  return { planCode: "pro_family", baseSeats: 6 };
}

serve(async (req: Request) => {
  if (req.method !== "POST") {
    return new Response(JSON.stringify({ error: "Method not allowed" }), { status: 405 });
  }

  const expectedSecret = Deno.env.get("REVENUECAT_WEBHOOK_SECRET") || "";
  const authHeader = req.headers.get("authorization") || "";
  if (!expectedSecret || authHeader !== `Bearer ${expectedSecret}`) {
    return new Response(JSON.stringify({ error: "Unauthorized" }), { status: 401 });
  }

  const sbUrl = Deno.env.get("SUPABASE_URL") || "";
  const sbKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "";
  const supabase = createClient(sbUrl, sbKey);

  try {
    const body = await req.json();
    const ev = body?.event;
    if (!ev || !ev.id || !ev.type) {
      return new Response(JSON.stringify({ error: "Invalid RevenueCat payload" }), { status: 400 });
    }

    const { data: seen } = await supabase
      .from("revenuecat_webhook_events")
      .select("event_id")
      .eq("event_id", ev.id)
      .maybeSingle();
    if (seen) {
      return new Response(JSON.stringify({ ok: true, duplicate: true }), { status: 200 });
    }

    const appUserId = String(ev.app_user_id || "").trim();
    const productId = String(ev.product_id || "");
    const store = String(ev.store || "").toLowerCase();
    const expMs = Number(ev.expiration_at_ms || 0);
    const validUntil = expMs > 0 ? new Date(expMs).toISOString() : null;
    const { planCode, baseSeats } = mapProductToPlan(productId);

    const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(appUserId);
    if (isUuid) {
      let nextStatus = "active";
      if (ev.type === "EXPIRATION") nextStatus = "expired";
      else if (ev.type === "BILLING_ISSUE") nextStatus = "grace";
      else if (ev.type === "CANCELLATION") nextStatus = (expMs > Date.now()) ? "active" : "expired";
      else if (!ACTIVE_EVENTS.has(ev.type)) nextStatus = (expMs > Date.now()) ? "active" : "expired";

      const { data: hhRow } = await supabase
        .from("household_members")
        .select("household_id")
        .eq("user_id", appUserId)
        .limit(1)
        .maybeSingle();

      const { data: existingPool } = await supabase
        .from("license_pools")
        .select("id")
        .eq("owner_user_id", appUserId)
        .limit(1)
        .maybeSingle();

      const payload = {
        owner_user_id: appUserId,
        rc_customer_id: appUserId,
        plan_code: planCode,
        base_seats: baseSeats,
        status: nextStatus,
        store: store || "play_store",
        household_id: hhRow?.household_id || null,
        valid_until: validUntil,
        updated_at: new Date().toISOString()
      };

      if (existingPool?.id) {
        await supabase.from("license_pools").update(payload).eq("id", existingPool.id);
      } else {
        await supabase.from("license_pools").insert(payload);
      }
    }

    await supabase.from("revenuecat_webhook_events").insert({
      event_id: ev.id,
      event_type: ev.type,
      app_user_id: appUserId,
      product_id: productId,
      store: store
    });

    return new Response(JSON.stringify({ ok: true, type: ev.type, user: appUserId }), {
      status: 200,
      headers: { "Content-Type": "application/json" }
    });
  } catch (err) {
    return new Response(JSON.stringify({ error: String(err) }), { status: 500 });
  }
});
