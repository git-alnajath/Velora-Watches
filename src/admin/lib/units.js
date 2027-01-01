// Unit families, variant modes and formatting helpers shared by the admin console.

export const UNIT_FAMILIES = {
  count: {
    label: "Count / Pieces",
    hint: "Sold as individual items (piece, pair, set, pack…)",
    units: [
      { value: "piece", label: "Piece (pc)" },
      { value: "pair", label: "Pair" },
      { value: "set", label: "Set" },
      { value: "pack", label: "Pack" },
      { value: "dozen", label: "Dozen" },
    ],
  },
  weight: {
    label: "Weight",
    hint: "Sold by weight (grams, kilograms…)",
    units: [
      { value: "g", label: "Gram (g)" },
      { value: "kg", label: "Kilogram (kg)" },
      { value: "mg", label: "Milligram (mg)" },
      { value: "lb", label: "Pound (lb)" },
    ],
  },
  volume: {
    label: "Volume",
    hint: "Sold by volume (millilitres, litres…)",
    units: [
      { value: "ml", label: "Millilitre (ml)" },
      { value: "l", label: "Litre (L)" },
    ],
  },
  length: {
    label: "Length",
    hint: "Sold by length (metre, yard, centimetre…)",
    units: [
      { value: "metre", label: "Metre (m)" },
      { value: "cm", label: "Centimetre (cm)" },
      { value: "yard", label: "Yard (yd)" },
      { value: "inch", label: "Inch (in)" },
    ],
  },
};

export const VARIANT_MODES = {
  simple: {
    label: "Simple pricing",
    short: "Simple",
    hint: "One price and stock for the whole product. Best for watches, gadgets and single-SKU items.",
  },
  size: {
    label: "Size chart",
    short: "Size chart",
    hint: "Apparel-style sizes (S, M, L…) with a measurement chart and per-size price and stock.",
  },
  unit: {
    label: "Unit / pack options",
    short: "Unit options",
    hint: "Sell in multiple quantities such as 250 g / 500 g / 1 kg or 1 m / 2 m / 5 m with per-option price and stock.",
  },
};

export const SIZE_CHART_UNITS = [
  { value: "in", label: "Inches (in)" },
  { value: "cm", label: "Centimetres (cm)" },
];

export const ATTRIBUTE_TYPES = [
  { value: "text", label: "Text" },
  { value: "number", label: "Number" },
  { value: "select", label: "Dropdown" },
];

export function unitsForFamily(family) {
  return UNIT_FAMILIES[family]?.units || [];
}

export function isUnitInFamily(family, unit) {
  return unitsForFamily(family).some((u) => u.value === unit);
}

export function unitLabel(unit) {
  for (const family of Object.values(UNIT_FAMILIES)) {
    const found = family.units.find((u) => u.value === unit);
    if (found) return found.label;
  }
  return unit || "—";
}

export function unitShort(unit) {
  const label = unitLabel(unit);
  const match = /\(([^)]+)\)/.exec(label);
  return match ? match[1] : label;
}

export function familyLabel(family) {
  return UNIT_FAMILIES[family]?.label || family || "—";
}

export function variantModeLabel(mode) {
  return VARIANT_MODES[mode]?.label || mode || "—";
}

/** Short human summary of how a product is priced. */
export function pricingSummary(mode, price, unit) {
  if (mode === "size") return `Per size · base unit ${unitShort(unit)}`;
  if (mode === "unit") return `Per pack option · base unit ${unitShort(unit)}`;
  return `${formatINR(price)} / ${unitShort(unit)}`;
}

// ------------------------------------------------------------------ formatting
export function formatINR(value, withDecimals = false) {
  const num = Number(value) || 0;
  return `₹${num.toLocaleString("en-IN", {
    minimumFractionDigits: withDecimals ? 2 : 0,
    maximumFractionDigits: withDecimals ? 2 : 0,
  })}`;
}

export function formatCompactINR(value) {
  const num = Number(value) || 0;
  if (num >= 10000000) return `₹${(num / 10000000).toFixed(2)} Cr`;
  if (num >= 100000) return `₹${(num / 100000).toFixed(2)} L`;
  if (num >= 1000) return `₹${(num / 1000).toFixed(1)}K`;
  return `₹${num.toFixed(0)}`;
}

export function formatDate(value, withTime = false) {
  if (!value) return "—";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "—";
  const opts = { day: "2-digit", month: "short", year: "numeric" };
  if (withTime) {
    opts.hour = "2-digit";
    opts.minute = "2-digit";
  }
  return d.toLocaleDateString("en-IN", opts);
}

export function initials(name) {
  return String(name || "?")
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join("");
}

export function priceRange(variants) {
  const prices = (variants || []).map((v) => Number(v.price) || 0).filter((n) => Number.isFinite(n));
  if (!prices.length) return { min: 0, max: 0 };
  return { min: Math.min(...prices), max: Math.max(...prices) };
}
