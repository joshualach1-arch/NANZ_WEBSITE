import { createClient } from "npm:@supabase/supabase-js@2.57.4";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, X-NANZ-TRADING-KEY",
};

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: {
      ...corsHeaders,
      "Content-Type": "application/json",
      "Cache-Control": "no-store",
    },
  });

function constantTimeEqual(a: string, b: string): boolean {
  const encoder = new TextEncoder();
  const aa = encoder.encode(a);
  const bb = encoder.encode(b);
  if (aa.length !== bb.length) return false;

  let diff = 0;
  for (let i = 0; i < aa.length; i++) diff |= aa[i] ^ bb[i];
  return diff === 0;
}

const supabase = createClient(
  Deno.env.get("SUPABASE_URL")!,
  Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
  { auth: { persistSession: false, autoRefreshToken: false } },
);

async function readAll(table: string, columns: string) {
  const pageSize = 500;
  const all: Record<string, unknown>[] = [];

  for (let offset = 0; ; offset += pageSize) {
    const { data, error } = await supabase
      .from(table)
      .select(columns)
      .range(offset, offset + pageSize - 1);

    if (error) throw new Error(`${table}: ${error.message}`);

    const rows = data ?? [];
    all.push(...(rows as Record<string, unknown>[]));

    if (rows.length < pageSize) break;
    if (all.length >= 10000) {
      throw new Error(`${table}: result exceeds safe export limit`);
    }
  }

  return all;
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 204, headers: corsHeaders });
  }

  if (req.method !== "GET") return json({ error: "method_not_allowed" }, 405);

  const expected = Deno.env.get("NANZ_TRADING_API_KEY") ?? "";
  const supplied = req.headers.get("X-NANZ-TRADING-KEY") ?? "";

  if (!expected || !supplied || !constantTimeEqual(expected, supplied)) {
    return json({ error: "unauthorized" }, 401);
  }

  try {
    const [catalog, values, signers] = await Promise.all([
      readAll(
        "vault_pet_catalog",
        "id,pet_name,display_name,category,image_url,is_huge,is_exclusive,is_titanic,is_gargantuan",
      ),
      readAll(
        "vault_cosmic_values",
        "pet_id,cosmic_value,demand,source,fetched_at,updated_at,normal_value,golden_value,rainbow_value,shiny_value,golden_shiny_value,rainbow_shiny_value,normal_status,golden_status,rainbow_status,shiny_status,golden_shiny_status,rainbow_shiny_status",
      ),
      readAll(
        "vault_signers",
        "signer_name,cosmic_exclusive_value,cosmic_huge_value,cosmic_titanic_value,cosmic_demand,cosmic_exclusive_status,cosmic_huge_status,cosmic_titanic_status,cosmic_demand_status,cosmic_values_updated_at,verification_status",
      ),
    ]);

    const valuesByPet = new Map(values.map((row) => [String(row.pet_id), row]));

    const pets = catalog.map((pet) => {
      const value = valuesByPet.get(String(pet.id)) ?? {};

      return {
        pet_name: pet.display_name || pet.pet_name,
        category: pet.category,
        image_url: pet.image_url,
        normal_value: value.normal_value ?? value.cosmic_value ?? null,
        golden_value: value.golden_value ?? null,
        rainbow_value: value.rainbow_value ?? null,
        shiny_value: value.shiny_value ?? null,
        golden_shiny_value: value.golden_shiny_value ?? null,
        rainbow_shiny_value: value.rainbow_shiny_value ?? null,
        normal_status: value.normal_status ?? null,
        golden_status: value.golden_status ?? null,
        rainbow_status: value.rainbow_status ?? null,
        shiny_status: value.shiny_status ?? null,
        golden_shiny_status: value.golden_shiny_status ?? null,
        rainbow_shiny_status: value.rainbow_shiny_status ?? null,
        demand: value.demand ?? null,
        value_source: value.source ?? null,
        updated_at: value.updated_at ?? value.fetched_at ?? null,
      };
    });

    const signerRows = signers.map((signer) => ({
      signer_name: signer.signer_name,
      cosmic_exclusive_value: signer.cosmic_exclusive_value,
      cosmic_huge_value: signer.cosmic_huge_value,
      cosmic_titanic_value: signer.cosmic_titanic_value,
      cosmic_demand: signer.cosmic_demand,
      verification_status: signer.verification_status,
      updated_at: signer.cosmic_values_updated_at,
    }));

    return json({
      status: "ok",
      generated_at: new Date().toISOString(),
      pets,
      signers: signerRows,
    });
  } catch (error) {
    console.error("[nanz-trading-values] export failed", error);
    return json({ error: "values_export_failed" }, 500);
  }
});
