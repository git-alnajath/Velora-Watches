// Global product-type templates offered by the platform when creating a tenant.
// Tenants receive an independent deep copy — editing a tenant type never touches these.

export const TEMPLATES = [
  {
    key: "watches",
    name: "Watches",
    description: "Timepieces sold per piece with dial, strap and movement attributes.",
    color: "#8a6424",
    unitFamily: "count",
    baseUnit: "piece",
    variantMode: "simple",
    attributes: [
      {
        id: "a_dial",
        label: "Dial colour",
        inputType: "select",
        options: ["Black", "White", "Blue", "Green", "Gold", "Silver", "Rose Gold"],
        required: false,
      },
      {
        id: "a_strap",
        label: "Strap material",
        inputType: "select",
        options: ["Leather", "Stainless Steel", "Silicone", "Metal", "Fabric"],
        required: false,
      },
      {
        id: "a_movement",
        label: "Movement",
        inputType: "select",
        options: ["Quartz", "Automatic", "Smart"],
        required: false,
      },
    ],
  },
  {
    key: "apparel",
    name: "Dresses & Apparel",
    description: "Clothing sold per piece with a size chart and per-size pricing.",
    color: "#b06a7a",
    unitFamily: "count",
    baseUnit: "piece",
    variantMode: "size",
    sizeChart: {
      unit: "in",
      columns: [
        { id: "c_bust", label: "Bust" },
        { id: "c_waist", label: "Waist" },
        { id: "c_hip", label: "Hip" },
        { id: "c_length", label: "Length" },
      ],
      rows: [
        { label: "XS", values: { c_bust: "32", c_waist: "26", c_hip: "34", c_length: "44" } },
        { label: "S", values: { c_bust: "34", c_waist: "28", c_hip: "36", c_length: "45" } },
        { label: "M", values: { c_bust: "36", c_waist: "30", c_hip: "38", c_length: "46" } },
        { label: "L", values: { c_bust: "38", c_waist: "32", c_hip: "40", c_length: "47" } },
        { label: "XL", values: { c_bust: "40", c_waist: "34", c_hip: "42", c_length: "48" } },
      ],
    },
    attributes: [
      {
        id: "a_fabric",
        label: "Fabric",
        inputType: "select",
        options: ["Cotton", "Linen", "Silk Blend", "Chanderi", "Rayon", "Denim"],
        required: false,
      },
      {
        id: "a_pattern",
        label: "Pattern",
        inputType: "select",
        options: ["Solid", "Floral", "Block Print", "Striped", "Checked"],
        required: false,
      },
      {
        id: "a_occasion",
        label: "Occasion",
        inputType: "select",
        options: ["Everyday", "Work", "Festive", "Evening"],
        required: false,
      },
    ],
  },
  {
    key: "grocery",
    name: "Grocery & Staples",
    description: "Pantry goods sold by weight in 100 g, 250 g, 500 g and 1 kg packs.",
    color: "#2f7a45",
    unitFamily: "weight",
    baseUnit: "g",
    variantMode: "unit",
    unitOptions: [
      { id: "uo_100g", label: "100 g", qty: 100 },
      { id: "uo_250g", label: "250 g", qty: 250 },
      { id: "uo_500g", label: "500 g", qty: 500 },
      { id: "uo_1kg", label: "1 kg", qty: 1000 },
    ],
    attributes: [
      { id: "a_brand", label: "Brand", inputType: "text", required: false },
      {
        id: "a_shelf",
        label: "Shelf life",
        inputType: "select",
        options: ["3 months", "6 months", "12 months", "18 months", "24 months"],
        required: false,
      },
    ],
  },
  {
    key: "fabrics",
    name: "Fabrics & Textiles",
    description: "Fabric sold by the metre in 1 m, 2 m, 5 m and 10 m cuts.",
    color: "#3b5f9e",
    unitFamily: "length",
    baseUnit: "metre",
    variantMode: "unit",
    unitOptions: [
      { id: "uo_1m", label: "1 metre", qty: 1 },
      { id: "uo_2m", label: "2 metres", qty: 2 },
      { id: "uo_5m", label: "5 metres", qty: 5 },
      { id: "uo_10m", label: "10 metres", qty: 10 },
    ],
    attributes: [
      { id: "a_fabric", label: "Fabric", inputType: "text", required: false },
      { id: "a_width", label: "Width (in)", inputType: "number", required: false },
      { id: "a_colour", label: "Colour", inputType: "text", required: false },
    ],
  },
  {
    key: "electronics",
    name: "Electronics & Gadgets",
    description: "Simple per-piece gadgets with colour, warranty and model attributes.",
    color: "#5b3e8e",
    unitFamily: "count",
    baseUnit: "piece",
    variantMode: "simple",
    attributes: [
      { id: "a_colour", label: "Colour", inputType: "text", required: false },
      {
        id: "a_warranty",
        label: "Warranty",
        inputType: "select",
        options: ["6 months", "1 year", "2 years", "3 years"],
        required: false,
      },
      { id: "a_model", label: "Model", inputType: "text", required: false },
    ],
  },
];

export const TEMPLATE_MAP = TEMPLATES.reduce((acc, tpl) => {
  acc[tpl.key] = tpl;
  return acc;
}, {});

export function uid(prefix = "id") {
  return `${prefix}_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;
}

export function cloneTemplate(tpl, tenantId, overrides = {}) {
  const base = {
    id: uid("ty"),
    tenantId,
    name: tpl.name,
    description: tpl.description || "",
    color: tpl.color || "#8a6424",
    unitFamily: tpl.unitFamily,
    baseUnit: tpl.baseUnit,
    variantMode: tpl.variantMode,
    attributes: (tpl.attributes || []).map((a) => ({
      id: a.id || uid("attr"),
      label: a.label,
      inputType: a.inputType || "text",
      options: a.options ? [...a.options] : undefined,
      required: !!a.required,
    })),
    unitOptions: (tpl.unitOptions || []).map((o) => ({ id: o.id || uid("uo"), label: o.label, qty: o.qty })),
    sizeChart: tpl.sizeChart
      ? {
          unit: tpl.sizeChart.unit || "in",
          columns: (tpl.sizeChart.columns || []).map((c) => ({ id: c.id || uid("c"), label: c.label })),
          rows: (tpl.sizeChart.rows || []).map((r) => ({ label: r.label, values: { ...(r.values || {}) } })),
        }
      : null,
    isSystem: false,
    templateKey: tpl.key || null,
    createdAt: new Date().toISOString(),
  };
  return { ...base, ...overrides };
}
