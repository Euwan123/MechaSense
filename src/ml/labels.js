/** Fault taxonomy aligned with capstone CNN output (5 classes) */
export const CLASS_ORDER = [
  'normal',
  'engine_knock',
  'belt_squeal',
  'brake_grind',
  'exhaust_rattle',
];

export const CLASS_INDEX = CLASS_ORDER.reduce((acc, k, i) => {
  acc[k] = i;
  return acc;
}, {});
