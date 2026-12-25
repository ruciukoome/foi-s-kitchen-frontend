/**
 * Server-only Paystack order helpers: strict pricing, payment reconciliation
 * and the kitchen/customer notification on a confirmed payment.
 */
import { getSupabaseAdmin } from "@/integrations/supabase-external/admin.server";
import { orderBusinessEmail, orderCustomerEmail } from "@/lib/email-templates/order";

import { priceCartRows, type CheckoutLine, type CartPriceResult } from "@/lib/cart-pricing";
import { planTierId, resolveMealCategoryConfig } from "@/lib/meal-prep";

/** Looks up only the requested menu dishes and service packages; fails closed. */
export async function priceCart(lines: CheckoutLine[]): Promise<CartPriceResult> {
  const menuIds = [...new Set(lines.filter((l) => planTierId(l.id) === null).map((l) => l.id))];
  const tierIds = [...new Set(lines.map((l) => planTierId(l.id)).filter((id): id is string => id !== null))];
  const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  if ([...menuIds, ...tierIds].some((id) => !uuid.test(id))) {
    return { ok: false, error: "Some items in your cart are no longer available. Please refresh your cart." };
  }
  const admin = getSupabaseAdmin();
  const [menu, tiers, categories] = await Promise.all([
    menuIds.length ? admin.from("menu_items").select("id, name, price").in("id", menuIds) : Promise.resolve({ data: [], error: null }),
    tierIds.length ? admin.from("service_tiers").select("id, name, price, service_category").in("id", tierIds) : Promise.resolve({ data: [], error: null }),
    lines.some((line) => line.mealPrep) ? admin.from("page_sections").select("content").eq("page_slug", "services").eq("section_key", "meal-prep-categories").maybeSingle() : Promise.resolve({ data: null, error: null }),
  ]);
  if (categories.error) return { ok: false, error: "We couldn't check meal choices just now. Please try again." };
  if (menu.error || tiers.error || !menu.data || !tiers.data) {
    console.error("Cart price lookup failed", menu.error || tiers.error);
    return { ok: false, error: "We couldn't check prices just now. Please try again." };
  }
  try {
    const config = resolveMealCategoryConfig(categories.data?.content);
    return priceCartRows(lines, menu.data, tiers.data, config);
  } catch {
    return { ok: false, error: "We couldn't check meal choices just now. Please contact the kitchen." };
  }
}

type PaystackTx = {
  status?: string;
  amount?: number;
  currency?: string;
  channel?: string;
  customer?: { email?: string };
};

type OrderRow = {
  id: string;
  total: number;
  payment_status: string;
  guest_name: string | null;
  guest_phone: string | null;
  user_id: string | null;
  items: { name: string; qty: number; price: number }[];
  method: string;
  address: string | null;
  preferred_time: string | null;
  notes: string | null;
};

export type ReconcileResult =
  | { state: "paid"; amount: number; channel: string | null }
  | { state: "not_paid"; status: string }
  | { state: "mismatch" }
  | { state: "no_order" }
  | { state: "error" };

/**
 * Applies a Paystack transaction to its order. Only a successful charge whose
 * amount and currency match the order total marks it paid; a paid order is
 * never downgraded. Throws only on database errors (so webhooks can retry).
 */
export async function reconcilePayment(reference: string, tx: PaystackTx): Promise<ReconcileResult> {
  const admin = getSupabaseAdmin();
  const { data: order, error } = await admin
    .from("orders")
    .select("id, total, payment_status, guest_name, guest_phone, user_id, items, method, address, preferred_time, notes")
    .eq("payment_reference", reference)
    .maybeSingle<OrderRow>();
  if (error) throw error;
  if (!order) return { state: "no_order" };

  const amount = (tx.amount ?? 0) / 100;
  if (order.payment_status === "paid") return { state: "paid", amount, channel: tx.channel ?? null };

  if (tx.status !== "success") {
    // Only a definitive failure is recorded; pending/abandoned leaves it pending.
    if (tx.status === "failed") {
      const { error: upErr } = await admin
        .from("orders")
        .update({ payment_status: "failed" })
        .eq("id", order.id)
        .neq("payment_status", "paid");
      if (upErr) throw upErr;
    }
    return { state: "not_paid", status: tx.status ?? "unknown" };
  }

  const expected = Math.round(Number(order.total) * 100);
  if ((tx.currency ?? "").toUpperCase() !== "KES" || tx.amount !== expected) {
    console.error("Paystack amount mismatch", { reference, expected, got: tx.amount, currency: tx.currency });
    return { state: "mismatch" };
  }

  // Conditional update: only the first confirmation flips it, so emails go once.
  const { data: flipped, error: upErr } = await admin
    .from("orders")
    .update({ payment_status: "paid", paid_at: new Date().toISOString() })
    .eq("id", order.id)
    .neq("payment_status", "paid")
    .select("id");
  if (upErr) throw upErr;

  if (flipped && flipped.length > 0) {
    await notifyPaidOrder(order, reference, tx.customer?.email ?? null).catch((e) =>
      console.error("Paid-order email failed", e),
    );
  }
  return { state: "paid", amount, channel: tx.channel ?? null };
}

async function resolveResendKey(): Promise<string | null> {
  const env = process.env["RESEND_API_KEY"]?.trim();
  if (env) return env;
  const { data } = await getSupabaseAdmin()
    .from("admin_settings")
    .select("value")
    .eq("key", "resend_api_key")
    .maybeSingle();
  return data?.value?.trim() || null;
}

async function send(key: string, to: string, subject: string, html: string, from: string, replyTo?: string) {
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({ from, to: [to], subject, html, ...(replyTo ? { reply_to: replyTo } : {}) }),
  });
  if (!res.ok) console.error(`Resend failed [${res.status}]: ${await res.text()}`);
}

async function notifyPaidOrder(order: OrderRow, reference: string, email: string | null) {
  const key = await resolveResendKey();
  if (!key) return;
  let name = order.guest_name ?? "";
  let phone = order.guest_phone ?? "";
  if (order.user_id && (!name || !phone)) {
    const { data: p } = await getSupabaseAdmin()
      .from("profiles")
      .select("full_name, phone")
      .eq("id", order.user_id)
      .maybeSingle();
    name = name || p?.full_name || "Customer";
    phone = phone || p?.phone || "";
  }
  const data = {
    name: name || "Customer",
    phone,
    email: email ?? "",
    method: order.method,
    address: order.address ?? undefined,
    time: order.preferred_time ?? undefined,
    notes: order.notes ?? undefined,
    items: order.items,
  };
  const from = process.env["RESEND_FROM_ORDERS"] || `Foi's Kitchen <orders@foiskitchen.com>`;
  const inbox = process.env["ORDERS_INBOX"] || "orders@foiskitchen.com";
  await send(key, inbox, `New PAID order — ${data.name} (${reference})`, orderBusinessEmail(data, reference), from, email ?? undefined);
  if (email) {
    await send(key, email, `Your Foi's Kitchen order is in (${reference})`, orderCustomerEmail(data, reference), from);
  }
}
