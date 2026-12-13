// An n-channel enhancement MOSFET by the square law. The solver has no MOSFET device (it isn't
// piecewise linear), so a lesson works out the drain current here and puts the MOSFET into its
// circuit as a current source from drain to source.
//
// Saturation (V_DS ≥ V_GS − V_th): I_D = k(V_GS − V_th)², Fiore's equation 12.5.
// Ohmic (V_DS < V_GS − V_th): I_D = k[2(V_GS − V_th)V_DS − V_DS²], the standard form that
// meets the square law at the edge.
export function drainCurrent(vgs, vds, { k, vth }) {
  const ov = vgs - vth;
  if (ov <= 0) return 0;
  if (vds < ov) return k * (2 * ov * vds - vds * vds);
  return k * ov * ov;
}

// A grounded-source MOSFET with R_D up to V_DD and V_G on its gate: where it settles.
export function lowSide({ vg, vdd, rd, k, vth }) {
  const ov = vg - vth;
  if (ov <= 0) return { id: 0, vds: vdd, region: 'off' };
  const isat = k * ov * ov;
  if (vdd - rd * isat >= ov) return { id: isat, vds: vdd - rd * isat, region: 'saturation' };
  // ohmic: k(2·ov·v − v²) = (V_DD − v)/R_D, the smaller root of k·v² − (2k·ov + 1/R_D)·v + V_DD/R_D
  const b = 2 * k * ov + 1 / rd, c = vdd / rd;
  const vds = (2 * c) / (b + Math.sqrt(b * b - 4 * k * c)); // the small root, written to avoid cancellation
  return { id: (vdd - vds) / rd, vds, region: 'ohmic' };
}
