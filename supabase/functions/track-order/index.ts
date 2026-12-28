
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const allowedOrigins = [
  "https://homemadenonvegfood.in",
  "https://www.homemadenonvegfood.in",
];

Deno.serve(async (req) => {
  const origin = req.headers.get("origin") || "";
  const corsOrigin = allowedOrigins.includes(origin) ? origin : allowedOrigins[0];

  const corsHeaders = {
    "Access-Control-Allow-Origin": corsOrigin,
    "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Content-Type": "application/json",
  };

  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  if (req.method !== "POST") {
    return new Response(JSON.stringify({ error: "Method not allowed" }), {
      status: 405,
      headers: corsHeaders,
    });
  }

  try {
    const { order_number, phone } = await req.json();

    if (!order_number || !phone) {
      return new Response(JSON.stringify({ error: "Enter order number and mobile number." }), {
        status: 400,
        headers: corsHeaders,
      });
    }

    const cleanOrderNumber = String(order_number).trim();
    const cleanPhone = String(phone).replace(/\D/g, "");

    if (!cleanPhone || cleanPhone.length < 10 || cleanPhone.length > 13) {
      return new Response(JSON.stringify({ error: "Invalid order number or mobile number." }), {
        status: 400,
        headers: corsHeaders,
      });
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

    const admin = createClient(supabaseUrl, serviceKey);

    const { data: order, error } = await admin
      .from("orders")
      .select("order_number,status,order_type,total,customer_phone")
      .eq("order_number", cleanOrderNumber)
      .maybeSingle();

    if (error) throw error;

    const savedPhone = String(order?.customer_phone || "").replace(/\D/g, "");

    if (!order || savedPhone !== cleanPhone) {
      return new Response(JSON.stringify({
        error: "Order not found or details do not match.",
      }), {
        status: 404,
        headers: corsHeaders,
      });
    }

    return new Response(JSON.stringify({
      order_number: order.order_number,
      status: order.status,
      order_type: order.order_type,
      total: order.total,
    }), {
      status: 200,
      headers: corsHeaders,
    });

  } catch (error) {
    console.error("Tracking error:", error);

    return new Response(JSON.stringify({
      error: "Unable to track this order right now. Please try again.",
    }), {
      status: 500,
      headers: corsHeaders,
    });
  }
});
