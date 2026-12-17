export const DIMENSION_LIMITS = {
  cm: { width: [30, 300], height: [30, 300], depth: [20, 200] },
  inch: { width: [12, 118], height: [12, 118], depth: [8, 79] },
};

export function convertDimensionsToCentimetres(dimensions, unit) {
  const factor = unit === "inch" ? 2.54 : 1;
  return {
    width: dimensions.width * factor,
    height: dimensions.height * factor,
    depth: dimensions.depth * factor,
  };
}

export function convertDimensionsToUnit(dimensionsCentimetres, unit) {
  const factor = unit === "inch" ? 2.54 : 1;
  return {
    width: Number((dimensionsCentimetres.width / factor).toFixed(1)),
    height: Number((dimensionsCentimetres.height / factor).toFixed(1)),
    depth: Number((dimensionsCentimetres.depth / factor).toFixed(1)),
  };
}

export function validateCustomization({ dimensions, unit, drawers, doors, shelves, notes }) {
  const errors = {};
  const limits = DIMENSION_LIMITS[unit];

  ["width", "height", "depth"].forEach((key) => {
    const value = Number(dimensions[key]);
    if (!Number.isFinite(value) || value <= 0) {
      errors[key] = "Enter a positive value.";
    } else if (value < limits[key][0] || value > limits[key][1]) {
      errors[key] = `Use ${limits[key][0]}–${limits[key][1]} ${unit}.`;
    }
  });

  [
    ["drawers", drawers, 0, 12],
    ["doors", doors, 0, 12],
    ["shelves", shelves, 0, 20],
  ].forEach(([key, value, minimum, maximum]) => {
    const number = Number(value);
    if (!Number.isInteger(number) || number < minimum || number > maximum) {
      errors[key] = `Use a whole number from ${minimum} to ${maximum}.`;
    }
  });

  if (String(notes).length > 500) {
    errors.notes = "Keep special requirements to 500 characters or less.";
  }

  return errors;
}

export function calculateIndicativePrice({ basePrice, woodType, dimensions, unit }) {
  const base = Number(basePrice) || 0;
  const factor = Number(woodType?.priceMultiplier);
  const woodAdjustment = Number.isFinite(factor) && factor > 0
    ? base * (factor - 1)
    : 0;

  const centimetres = convertDimensionsToCentimetres(dimensions, unit);
  const standardVolumeCm = 180 * 160 * 45;
  const selectedVolumeCm = centimetres.width * centimetres.height * centimetres.depth;
  const dimensionAdjustment = base * 0.025 * ((selectedVolumeCm - standardVolumeCm) / standardVolumeCm);
  const boundedDimensionAdjustment = Math.max(-base * 0.15, dimensionAdjustment);

  return {
    basePrice: base,
    woodAdjustment: woodAdjustment * 0.5,
    dimensionAdjustment: boundedDimensionAdjustment,
    featureAdjustment: 0,
    total: Math.max(base, Math.round(base + woodAdjustment * 0.5 + boundedDimensionAdjustment)),
  };
}
