import { readFileSync } from "node:fs";
import { createServer } from "node:http";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/streamableHttp.js";
import {
  registerAppResource,
  registerAppTool,
  RESOURCE_MIME_TYPE,
} from "@modelcontextprotocol/ext-apps/server";
import { z } from "zod";

// ---------------------------------------------------------------------------
// Mock pharmacy data (San Francisco area)
// ---------------------------------------------------------------------------
const PHARMACIES = [
  {
    id: "pharm-1",
    name: "Castro Pharmacy",
    address: "4001 18th St, San Francisco, CA 94114",
    lat: 37.7608,
    lng: -122.4346,
    phone: "(415) 555-0101",
    hours: "Mon-Fri 8am-9pm, Sat-Sun 9am-6pm",
    has_drive_through: false,
    has_delivery: true,
    is_24hr: false,
    open_now: true,
  },
  {
    id: "pharm-2",
    name: "Marina Health Drugs",
    address: "2299 Lombard St, San Francisco, CA 94123",
    lat: 37.7999,
    lng: -122.4382,
    phone: "(415) 555-0102",
    hours: "Mon-Fri 8am-8pm, Sat 9am-5pm",
    has_drive_through: true,
    has_delivery: false,
    is_24hr: false,
    open_now: true,
  },
  {
    id: "pharm-3",
    name: "Mission Wellness Pharmacy",
    address: "2480 Mission St, San Francisco, CA 94110",
    lat: 37.7569,
    lng: -122.4189,
    phone: "(415) 555-0103",
    hours: "Mon-Sat 8am-10pm, Sun 10am-6pm",
    has_drive_through: false,
    has_delivery: true,
    is_24hr: false,
    open_now: true,
  },
  {
    id: "pharm-4",
    name: "Sunset Rx",
    address: "1399 Irving St, San Francisco, CA 94122",
    lat: 37.7637,
    lng: -122.4735,
    phone: "(415) 555-0104",
    hours: "Mon-Fri 9am-7pm, Sat 10am-4pm",
    has_drive_through: true,
    has_delivery: true,
    is_24hr: false,
    open_now: true,
  },
  {
    id: "pharm-5",
    name: "North Beach Pharmacy",
    address: "701 Columbus Ave, San Francisco, CA 94133",
    lat: 37.8005,
    lng: -122.4111,
    phone: "(415) 555-0105",
    hours: "Open 24 hours",
    has_drive_through: false,
    has_delivery: false,
    is_24hr: true,
    open_now: true,
  },
  {
    id: "pharm-6",
    name: "SOMA Care Pharmacy",
    address: "345 4th St, San Francisco, CA 94107",
    lat: 37.7826,
    lng: -122.4002,
    phone: "(415) 555-0106",
    hours: "Mon-Fri 7am-8pm, Sat 9am-5pm",
    has_drive_through: false,
    has_delivery: true,
    is_24hr: false,
    open_now: true,
  },
  {
    id: "pharm-7",
    name: "Richmond Apothecary",
    address: "510 Clement St, San Francisco, CA 94118",
    lat: 37.7829,
    lng: -122.4649,
    phone: "(415) 555-0107",
    hours: "Mon-Fri 8:30am-7pm, Sat 9am-3pm",
    has_drive_through: false,
    has_delivery: false,
    is_24hr: false,
    open_now: false,
  },
  {
    id: "pharm-8",
    name: "Bayview Pharmacy",
    address: "4501 3rd St, San Francisco, CA 94124",
    lat: 37.7397,
    lng: -122.3883,
    phone: "(415) 555-0108",
    hours: "Open 24 hours",
    has_drive_through: true,
    has_delivery: true,
    is_24hr: true,
    open_now: true,
  },
];

// ---------------------------------------------------------------------------
// Mock formulary (drug database)
// ---------------------------------------------------------------------------
const FORMULARY = [
  {
    name: "Lipitor",
    generic_name: "atorvastatin",
    drug_class: "Statin (cholesterol-lowering)",
    tier: 1,
    copay: 10,
    retail_price: 45,
    generic_price: 8,
    requires_prior_auth: false,
    common_alternatives: ["rosuvastatin", "simvastatin"],
  },
  {
    name: "Amoxicillin",
    generic_name: "amoxicillin",
    drug_class: "Antibiotic (penicillin-type)",
    tier: 1,
    copay: 5,
    retail_price: 15,
    generic_price: 5,
    requires_prior_auth: false,
    common_alternatives: ["azithromycin", "cephalexin"],
  },
  {
    name: "Metformin",
    generic_name: "metformin",
    drug_class: "Antidiabetic (biguanide)",
    tier: 1,
    copay: 5,
    retail_price: 20,
    generic_price: 4,
    requires_prior_auth: false,
    common_alternatives: ["glipizide", "sitagliptin"],
  },
  {
    name: "Ozempic",
    generic_name: "semaglutide",
    drug_class: "GLP-1 receptor agonist",
    tier: 3,
    copay: 150,
    retail_price: 950,
    generic_price: null,
    requires_prior_auth: true,
    common_alternatives: ["Mounjaro", "Trulicity"],
  },
  {
    name: "Lisinopril",
    generic_name: "lisinopril",
    drug_class: "ACE inhibitor (blood pressure)",
    tier: 1,
    copay: 5,
    retail_price: 18,
    generic_price: 4,
    requires_prior_auth: false,
    common_alternatives: ["losartan", "amlodipine"],
  },
  {
    name: "Adderall",
    generic_name: "amphetamine/dextroamphetamine",
    drug_class: "CNS stimulant (ADHD)",
    tier: 2,
    copay: 35,
    retail_price: 280,
    generic_price: 30,
    requires_prior_auth: true,
    common_alternatives: ["Vyvanse", "Ritalin"],
  },
  {
    name: "Xanax",
    generic_name: "alprazolam",
    drug_class: "Benzodiazepine (anxiety)",
    tier: 2,
    copay: 15,
    retail_price: 40,
    generic_price: 10,
    requires_prior_auth: false,
    common_alternatives: ["lorazepam", "buspirone"],
  },
  {
    name: "Omeprazole",
    generic_name: "omeprazole",
    drug_class: "Proton pump inhibitor (acid reflux)",
    tier: 1,
    copay: 5,
    retail_price: 22,
    generic_price: 5,
    requires_prior_auth: false,
    common_alternatives: ["pantoprazole", "famotidine"],
  },
  {
    name: "Synthroid",
    generic_name: "levothyroxine",
    drug_class: "Thyroid hormone",
    tier: 1,
    copay: 10,
    retail_price: 35,
    generic_price: 8,
    requires_prior_auth: false,
    common_alternatives: ["Armour Thyroid", "liothyronine"],
  },
  {
    name: "Eliquis",
    generic_name: "apixaban",
    drug_class: "Anticoagulant (blood thinner)",
    tier: 3,
    copay: 75,
    retail_price: 550,
    generic_price: null,
    requires_prior_auth: false,
    common_alternatives: ["Xarelto", "warfarin"],
  },
  {
    name: "Warfarin",
    generic_name: "warfarin",
    drug_class: "Anticoagulant (blood thinner)",
    tier: 1,
    copay: 5,
    retail_price: 12,
    generic_price: 4,
    requires_prior_auth: false,
    common_alternatives: ["Eliquis", "Xarelto"],
  },
];

// ---------------------------------------------------------------------------
// Mock drug interactions
// ---------------------------------------------------------------------------
const INTERACTIONS = [
  {
    drugs: ["warfarin", "aspirin"],
    severity: "high",
    description:
      "Increased risk of serious bleeding. Aspirin and warfarin both affect blood clotting. Use together only under close medical supervision.",
  },
  {
    drugs: ["lisinopril", "potassium"],
    severity: "high",
    description:
      "Risk of dangerously high potassium levels (hyperkalemia). ACE inhibitors like lisinopril increase potassium retention.",
  },
  {
    drugs: ["alprazolam", "opioids"],
    severity: "high",
    description:
      "Life-threatening respiratory depression. Combining benzodiazepines with opioids significantly increases risk of overdose.",
  },
  {
    drugs: ["metformin", "alcohol"],
    severity: "moderate",
    description:
      "Increased risk of lactic acidosis and low blood sugar. Limit alcohol intake while on metformin.",
  },
  {
    drugs: ["omeprazole", "clopidogrel"],
    severity: "moderate",
    description:
      "Omeprazole may reduce the effectiveness of clopidogrel (Plavix), increasing the risk of heart attack or stroke.",
  },
  {
    drugs: ["lisinopril", "ibuprofen"],
    severity: "moderate",
    description:
      "NSAIDs like ibuprofen can reduce the blood-pressure-lowering effect of ACE inhibitors and increase kidney risk.",
  },
  {
    drugs: ["semaglutide", "insulin"],
    severity: "moderate",
    description:
      "Increased risk of hypoglycemia. Dose adjustments may be needed when using GLP-1 agonists with insulin.",
  },
  {
    drugs: ["atorvastatin", "grapefruit"],
    severity: "low",
    description:
      "Grapefruit can increase statin levels in the blood, raising the risk of side effects like muscle pain.",
  },
  {
    drugs: ["levothyroxine", "calcium"],
    severity: "low",
    description:
      "Calcium supplements can reduce absorption of levothyroxine. Take them at least 4 hours apart.",
  },
  {
    drugs: ["warfarin", "eliquis"],
    severity: "high",
    description:
      "Never combine two anticoagulants — extreme bleeding risk. Use one or the other, not both.",
  },
];

// ---------------------------------------------------------------------------
// Mock per-pharmacy drug pricing
// ---------------------------------------------------------------------------
const PHARMACY_PRICES = [
  // Lipitor / atorvastatin
  { pharmacy_id: "pharm-1", drug_name: "atorvastatin", price: 9.50 },
  { pharmacy_id: "pharm-2", drug_name: "atorvastatin", price: 12.00 },
  { pharmacy_id: "pharm-3", drug_name: "atorvastatin", price: 7.80 },
  { pharmacy_id: "pharm-4", drug_name: "atorvastatin", price: 11.25 },
  { pharmacy_id: "pharm-5", drug_name: "atorvastatin", price: 8.50 },
  { pharmacy_id: "pharm-6", drug_name: "atorvastatin", price: 14.00 },
  { pharmacy_id: "pharm-7", drug_name: "atorvastatin", price: 10.00 },
  { pharmacy_id: "pharm-8", drug_name: "atorvastatin", price: 8.00 },
  // Metformin
  { pharmacy_id: "pharm-1", drug_name: "metformin", price: 4.50 },
  { pharmacy_id: "pharm-2", drug_name: "metformin", price: 6.00 },
  { pharmacy_id: "pharm-3", drug_name: "metformin", price: 3.80 },
  { pharmacy_id: "pharm-4", drug_name: "metformin", price: 5.25 },
  { pharmacy_id: "pharm-5", drug_name: "metformin", price: 4.00 },
  { pharmacy_id: "pharm-6", drug_name: "metformin", price: 7.00 },
  { pharmacy_id: "pharm-7", drug_name: "metformin", price: 4.75 },
  { pharmacy_id: "pharm-8", drug_name: "metformin", price: 3.50 },
  // Ozempic / semaglutide
  { pharmacy_id: "pharm-1", drug_name: "semaglutide", price: 920.00 },
  { pharmacy_id: "pharm-2", drug_name: "semaglutide", price: 950.00 },
  { pharmacy_id: "pharm-3", drug_name: "semaglutide", price: 890.00 },
  { pharmacy_id: "pharm-5", drug_name: "semaglutide", price: 935.00 },
  { pharmacy_id: "pharm-6", drug_name: "semaglutide", price: 960.00 },
  // Amoxicillin
  { pharmacy_id: "pharm-1", drug_name: "amoxicillin", price: 5.50 },
  { pharmacy_id: "pharm-2", drug_name: "amoxicillin", price: 7.00 },
  { pharmacy_id: "pharm-3", drug_name: "amoxicillin", price: 4.80 },
  { pharmacy_id: "pharm-4", drug_name: "amoxicillin", price: 6.25 },
  { pharmacy_id: "pharm-5", drug_name: "amoxicillin", price: 5.00 },
  { pharmacy_id: "pharm-6", drug_name: "amoxicillin", price: 8.00 },
  { pharmacy_id: "pharm-7", drug_name: "amoxicillin", price: 5.75 },
  { pharmacy_id: "pharm-8", drug_name: "amoxicillin", price: 4.50 },
  // Eliquis / apixaban
  { pharmacy_id: "pharm-1", drug_name: "apixaban", price: 530.00 },
  { pharmacy_id: "pharm-2", drug_name: "apixaban", price: 545.00 },
  { pharmacy_id: "pharm-3", drug_name: "apixaban", price: 510.00 },
  { pharmacy_id: "pharm-5", drug_name: "apixaban", price: 550.00 },
  { pharmacy_id: "pharm-6", drug_name: "apixaban", price: 560.00 },
  // Lisinopril
  { pharmacy_id: "pharm-1", drug_name: "lisinopril", price: 4.00 },
  { pharmacy_id: "pharm-2", drug_name: "lisinopril", price: 5.50 },
  { pharmacy_id: "pharm-3", drug_name: "lisinopril", price: 3.50 },
  { pharmacy_id: "pharm-4", drug_name: "lisinopril", price: 4.75 },
  { pharmacy_id: "pharm-5", drug_name: "lisinopril", price: 4.25 },
  { pharmacy_id: "pharm-6", drug_name: "lisinopril", price: 6.00 },
  { pharmacy_id: "pharm-7", drug_name: "lisinopril", price: 4.50 },
  { pharmacy_id: "pharm-8", drug_name: "lisinopril", price: 3.75 },
];

// ---------------------------------------------------------------------------
// Haversine distance (km)
// ---------------------------------------------------------------------------
function haversineKm(lat1, lng1, lat2, lng2) {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/** Fuzzy-match a drug name/generic from user text against the formulary. */
function findDrugInText(text) {
  const lower = text.toLowerCase();
  for (const drug of FORMULARY) {
    if (
      lower.includes(drug.name.toLowerCase()) ||
      lower.includes(drug.generic_name.toLowerCase())
    ) {
      return drug;
    }
  }
  return null;
}

/** Resolve a drug_name input to a formulary entry (brand or generic). */
function lookupDrug(drugName) {
  const lower = drugName.toLowerCase();
  return FORMULARY.find(
    (d) =>
      d.name.toLowerCase() === lower ||
      d.generic_name.toLowerCase() === lower
  );
}

/** Normalize a drug name to its generic form for price lookups. */
function toGenericName(drugName) {
  const drug = lookupDrug(drugName);
  return drug ? drug.generic_name : drugName.toLowerCase();
}

// ---------------------------------------------------------------------------
// Load UI HTML
// ---------------------------------------------------------------------------
const mapHtml = readFileSync("public/pharmacy-map.html", "utf8");

// ---------------------------------------------------------------------------
// Tool input schemas
// ---------------------------------------------------------------------------
const findNearbySchema = {
  latitude: z.number().describe("User latitude"),
  longitude: z.number().describe("User longitude"),
  radius_km: z.number().optional().default(5).describe("Search radius in km (default 5)"),
  open_now: z.boolean().optional().describe("Only show pharmacies currently open"),
  has_drive_through: z.boolean().optional().describe("Only show pharmacies with drive-through"),
  has_delivery: z.boolean().optional().describe("Only show pharmacies with delivery"),
  is_24hr: z.boolean().optional().describe("Only show 24-hour pharmacies"),
};

const getDetailsSchema = {
  pharmacy_id: z.string().min(1).describe("Pharmacy ID"),
};

const askRxSchema = {
  question: z
    .string()
    .min(1)
    .describe("A plain-language question about a prescription drug — coverage, cost, alternatives, etc."),
};

const comparePricesSchema = {
  drug_name: z.string().min(1).describe("Drug name (brand or generic)"),
  latitude: z.number().optional().describe("User latitude for sorting by distance"),
  longitude: z.number().optional().describe("User longitude for sorting by distance"),
};

const checkInteractionsSchema = {
  drug_names: z
    .array(z.string().min(1))
    .min(2)
    .describe("List of drug names to check for interactions (at least 2)"),
};

// ---------------------------------------------------------------------------
// Server factory
// ---------------------------------------------------------------------------
function createPharmacyServer() {
  const server = new McpServer({
    name: "pharmacy-rx-assistant",
    version: "2.0.0",
  });

  // Register UI resource
  registerAppResource(
    server,
    "pharmacy-map",
    "ui://widget/pharmacy-map.html",
    {},
    async () => ({
      contents: [
        {
          uri: "ui://widget/pharmacy-map.html",
          mimeType: RESOURCE_MIME_TYPE,
          text: mapHtml,
        },
      ],
    })
  );

  // -------------------------------------------------------------------------
  // Tool: find_nearby_pharmacies (enhanced with filters)
  // -------------------------------------------------------------------------
  registerAppTool(
    server,
    "find_nearby_pharmacies",
    {
      title: "Find nearby pharmacies",
      description:
        "Search for pharmacies near a location. Supports optional filters: open_now, has_drive_through, has_delivery, is_24hr.",
      inputSchema: findNearbySchema,
      _meta: { ui: { resourceUri: "ui://widget/pharmacy-map.html" } },
    },
    async ({ latitude, longitude, radius_km, open_now, has_drive_through, has_delivery, is_24hr }) => {
      const radius = radius_km ?? 5;
      let filtered = PHARMACIES;

      if (open_now) filtered = filtered.filter((p) => p.open_now);
      if (has_drive_through) filtered = filtered.filter((p) => p.has_drive_through);
      if (has_delivery) filtered = filtered.filter((p) => p.has_delivery);
      if (is_24hr) filtered = filtered.filter((p) => p.is_24hr);

      const results = filtered
        .map((p) => ({
          ...p,
          distance_km:
            Math.round(haversineKm(latitude, longitude, p.lat, p.lng) * 100) / 100,
        }))
        .filter((p) => p.distance_km <= radius)
        .sort((a, b) => a.distance_km - b.distance_km);

      const appliedFilters = [
        open_now && "open now",
        has_drive_through && "drive-through",
        has_delivery && "delivery",
        is_24hr && "24-hour",
      ].filter(Boolean);

      const filterNote =
        appliedFilters.length > 0
          ? ` (filtered by: ${appliedFilters.join(", ")})`
          : "";

      const text =
        results.length === 0
          ? `No pharmacies found within ${radius} km${filterNote}.`
          : `Found ${results.length} pharmacy(ies) nearby${filterNote}:\n` +
            results
              .map(
                (p, i) =>
                  `${i + 1}. ${p.name} — ${p.address} (${p.distance_km} km away)${p.is_24hr ? " [24hr]" : ""}${p.has_drive_through ? " [Drive-through]" : ""}${p.has_delivery ? " [Delivery]" : ""}`
              )
              .join("\n");

      return {
        content: [{ type: "text", text }],
        structuredContent: {
          action: "show_pharmacies",
          userLocation: { lat: latitude, lng: longitude },
          pharmacies: results,
        },
      };
    }
  );

  // -------------------------------------------------------------------------
  // Tool: get_pharmacy_details
  // -------------------------------------------------------------------------
  registerAppTool(
    server,
    "get_pharmacy_details",
    {
      title: "Get pharmacy details",
      description: "Get full details for a specific pharmacy by its ID.",
      inputSchema: getDetailsSchema,
      _meta: { ui: { resourceUri: "ui://widget/pharmacy-map.html" } },
    },
    async ({ pharmacy_id }) => {
      const pharmacy = PHARMACIES.find((p) => p.id === pharmacy_id);
      if (!pharmacy) {
        return {
          content: [{ type: "text", text: `Pharmacy "${pharmacy_id}" not found.` }],
          structuredContent: { action: "error", message: "Pharmacy not found" },
        };
      }

      const features = [
        pharmacy.is_24hr && "24-hour",
        pharmacy.has_drive_through && "Drive-through",
        pharmacy.has_delivery && "Delivery",
      ].filter(Boolean);

      const text = [
        `**${pharmacy.name}**`,
        `Address: ${pharmacy.address}`,
        `Phone: ${pharmacy.phone}`,
        `Hours: ${pharmacy.hours}`,
        features.length > 0 ? `Features: ${features.join(", ")}` : null,
      ]
        .filter(Boolean)
        .join("\n");

      return {
        content: [{ type: "text", text }],
        structuredContent: { action: "show_pharmacy_detail", pharmacy },
      };
    }
  );

  // -------------------------------------------------------------------------
  // Tool: ask_rx
  // -------------------------------------------------------------------------
  registerAppTool(
    server,
    "ask_rx",
    {
      title: "Ask about a prescription",
      description:
        "Ask anything about a prescription drug in plain language — coverage, cost, generic alternatives, savings, prior authorization, and more.",
      inputSchema: askRxSchema,
      _meta: { ui: { resourceUri: "ui://widget/pharmacy-map.html" } },
    },
    async ({ question }) => {
      const drug = findDrugInText(question);

      if (!drug) {
        return {
          content: [
            {
              type: "text",
              text: "I couldn't identify a specific drug in your question. Try asking about a drug by name — for example, \"Is Lipitor covered?\" or \"How much does metformin cost?\"",
            },
          ],
          structuredContent: {
            action: "show_rx_answer",
            found: false,
            message: "No drug identified in question.",
          },
        };
      }

      const tierLabels = {
        1: "Tier 1 — Preferred Generic (lowest cost)",
        2: "Tier 2 — Preferred Brand",
        3: "Tier 3 — Non-Preferred / Specialty (highest cost)",
      };

      const savingsNote =
        drug.generic_price != null
          ? `Switching to generic ${drug.generic_name} saves ~$${(drug.retail_price - drug.generic_price).toFixed(2)} per fill.`
          : "No generic equivalent is currently available.";

      const lines = [
        `**${drug.name}** (${drug.generic_name})`,
        `Class: ${drug.drug_class}`,
        `Coverage: ${tierLabels[drug.tier] ?? `Tier ${drug.tier}`}`,
        `Copay: $${drug.copay}`,
        `Retail price: $${drug.retail_price}`,
        drug.generic_price != null ? `Generic price: $${drug.generic_price}` : null,
        `Prior authorization: ${drug.requires_prior_auth ? "Required" : "Not required"}`,
        "",
        savingsNote,
        drug.common_alternatives.length > 0
          ? `Alternatives: ${drug.common_alternatives.join(", ")}`
          : null,
      ]
        .filter((l) => l != null)
        .join("\n");

      return {
        content: [{ type: "text", text: lines }],
        structuredContent: {
          action: "show_rx_answer",
          found: true,
          drug: {
            name: drug.name,
            generic_name: drug.generic_name,
            drug_class: drug.drug_class,
            tier: drug.tier,
            tier_label: tierLabels[drug.tier] ?? `Tier ${drug.tier}`,
            copay: drug.copay,
            retail_price: drug.retail_price,
            generic_price: drug.generic_price,
            requires_prior_auth: drug.requires_prior_auth,
            savings:
              drug.generic_price != null
                ? drug.retail_price - drug.generic_price
                : null,
            common_alternatives: drug.common_alternatives,
          },
        },
      };
    }
  );

  // -------------------------------------------------------------------------
  // Tool: compare_drug_prices
  // -------------------------------------------------------------------------
  registerAppTool(
    server,
    "compare_drug_prices",
    {
      title: "Compare drug prices",
      description:
        "Compare prices for a specific drug across nearby pharmacies. Shows which pharmacy has the best price.",
      inputSchema: comparePricesSchema,
      _meta: { ui: { resourceUri: "ui://widget/pharmacy-map.html" } },
    },
    async ({ drug_name, latitude, longitude }) => {
      const genericName = toGenericName(drug_name);
      const drugInfo = lookupDrug(drug_name);

      const prices = PHARMACY_PRICES.filter(
        (pp) => pp.drug_name === genericName
      );

      if (prices.length === 0) {
        return {
          content: [
            {
              type: "text",
              text: `No pricing data found for "${drug_name}". Available drugs: ${[...new Set(PHARMACY_PRICES.map((p) => p.drug_name))].join(", ")}`,
            },
          ],
          structuredContent: {
            action: "show_price_comparison",
            found: false,
          },
        };
      }

      const comparisons = prices
        .map((pp) => {
          const pharmacy = PHARMACIES.find((p) => p.id === pp.pharmacy_id);
          if (!pharmacy) return null;
          const distance_km =
            latitude != null && longitude != null
              ? Math.round(
                  haversineKm(latitude, longitude, pharmacy.lat, pharmacy.lng) * 100
                ) / 100
              : null;
          return {
            pharmacy_id: pharmacy.id,
            pharmacy_name: pharmacy.name,
            address: pharmacy.address,
            lat: pharmacy.lat,
            lng: pharmacy.lng,
            price: pp.price,
            distance_km,
          };
        })
        .filter(Boolean)
        .sort((a, b) => a.price - b.price);

      const displayName = drugInfo
        ? `${drugInfo.name} (${drugInfo.generic_name})`
        : drug_name;

      const text =
        `Price comparison for **${displayName}**:\n` +
        comparisons
          .map(
            (c, i) =>
              `${i + 1}. ${c.pharmacy_name} — $${c.price.toFixed(2)}${c.distance_km != null ? ` (${c.distance_km} km)` : ""}`
          )
          .join("\n") +
        `\n\nBest price: $${comparisons[0].price.toFixed(2)} at ${comparisons[0].pharmacy_name}`;

      return {
        content: [{ type: "text", text }],
        structuredContent: {
          action: "show_price_comparison",
          found: true,
          drug_name: displayName,
          generic_name: genericName,
          comparisons,
          userLocation:
            latitude != null && longitude != null
              ? { lat: latitude, lng: longitude }
              : null,
        },
      };
    }
  );

  // -------------------------------------------------------------------------
  // Tool: check_drug_interactions
  // -------------------------------------------------------------------------
  registerAppTool(
    server,
    "check_drug_interactions",
    {
      title: "Check drug interactions",
      description:
        "Check for known interactions between two or more drugs. Returns severity and description of each interaction found.",
      inputSchema: checkInteractionsSchema,
      _meta: { ui: { resourceUri: "ui://widget/pharmacy-map.html" } },
    },
    async ({ drug_names }) => {
      // Normalize all input names to generic
      const normalized = drug_names.map((n) => {
        const drug = lookupDrug(n);
        return drug ? drug.generic_name.toLowerCase() : n.toLowerCase();
      });

      const found = [];
      // Check all pairs
      for (let i = 0; i < normalized.length; i++) {
        for (let j = i + 1; j < normalized.length; j++) {
          const a = normalized[i];
          const b = normalized[j];
          for (const interaction of INTERACTIONS) {
            const pair = interaction.drugs.map((d) => d.toLowerCase());
            if (
              (pair.includes(a) && pair.includes(b)) ||
              (pair[0] === a && pair[1] === b) ||
              (pair[0] === b && pair[1] === a)
            ) {
              found.push({
                drug_a: drug_names[i],
                drug_b: drug_names[j],
                severity: interaction.severity,
                description: interaction.description,
              });
            }
          }
        }
      }

      const severityOrder = { high: 0, moderate: 1, low: 2 };
      found.sort(
        (a, b) =>
          (severityOrder[a.severity] ?? 3) - (severityOrder[b.severity] ?? 3)
      );

      const text =
        found.length === 0
          ? `No known interactions found between: ${drug_names.join(", ")}. Always consult your pharmacist or doctor for personalized advice.`
          : `Found ${found.length} interaction(s):\n` +
            found
              .map(
                (f) =>
                  `[${f.severity.toUpperCase()}] ${f.drug_a} + ${f.drug_b}: ${f.description}`
              )
              .join("\n\n");

      return {
        content: [{ type: "text", text }],
        structuredContent: {
          action: "show_interactions",
          drug_names,
          interactions: found,
        },
      };
    }
  );

  return server;
}

// ---------------------------------------------------------------------------
// HTTP server
// ---------------------------------------------------------------------------
const port = Number(process.env.PORT ?? 8787);
const MCP_PATH = "/mcp";

const httpServer = createServer(async (req, res) => {
  if (!req.url) {
    res.writeHead(400).end("Missing URL");
    return;
  }

  const url = new URL(req.url, `http://${req.headers.host ?? "localhost"}`);

  // CORS preflight for /mcp and sub-routes
  if (req.method === "OPTIONS" && url.pathname.startsWith(MCP_PATH)) {
    res.writeHead(204, {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "POST, GET, DELETE, OPTIONS",
      "Access-Control-Allow-Headers": "content-type, mcp-session-id",
      "Access-Control-Expose-Headers": "Mcp-Session-Id",
    });
    res.end();
    return;
  }

  // Health check
  if (req.method === "GET" && url.pathname === "/") {
    res
      .writeHead(200, { "content-type": "text/plain" })
      .end("Pharmacy Rx Assistant MCP server");
    return;
  }

  // MCP endpoint
  const MCP_METHODS = new Set(["POST", "GET", "DELETE"]);
  if (url.pathname === MCP_PATH && req.method && MCP_METHODS.has(req.method)) {
    res.setHeader("Access-Control-Allow-Origin", "*");
    res.setHeader("Access-Control-Expose-Headers", "Mcp-Session-Id");

    const server = createPharmacyServer();
    const transport = new StreamableHTTPServerTransport({
      sessionIdGenerator: undefined, // stateless mode
      enableJsonResponse: true,
    });

    res.on("close", () => {
      transport.close();
      server.close();
    });

    try {
      await server.connect(transport);
      await transport.handleRequest(req, res);
    } catch (error) {
      console.error("Error handling MCP request:", error);
      if (!res.headersSent) {
        res.writeHead(500).end("Internal server error");
      }
    }
    return;
  }

  // 404 for everything else (including OAuth discovery routes)
  res.writeHead(404).end("Not Found");
});

httpServer.listen(port, () => {
  console.log(
    `Pharmacy Rx Assistant MCP server listening on http://localhost:${port}${MCP_PATH}`
  );
});
