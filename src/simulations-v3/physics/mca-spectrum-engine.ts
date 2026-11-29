import {
  clampParameter,
  clampSimulationDt,
  createSeededRng,
  type McaChannelBin,
  type PhysicsEngine,
  type PhysicsState,
  type SeededRng,
} from "../core/types";

export const MEV_PER_U = 931.5;
export const MCA_CHANNEL_COUNT = 301; // Channels 0..300
export const MCA_KEV_PER_CHANNEL = 20; // 0 .. 6000 keV (0.00 .. 6.00 MeV)

export type McaReactionCaseId =
  | "po210_alpha"
  | "ra226_alpha"
  | "b10_neutron_alpha"
  | "co60_beta_gamma";

export interface NuclideTerm {
  readonly symbol: string;
  readonly nameVi: string;
  readonly A: number;
  readonly Z: number;
  readonly massU: number;
}

export interface SpectralPeakSpec {
  readonly id: string;
  readonly label: string;
  readonly detector: "PIPS" | "HPGe";
  readonly energyMeV: number;
  readonly fwhmKeV: number;
  readonly weight: number;
}

export interface McaReactionCase {
  readonly id: McaReactionCaseId;
  readonly shortTitle: string;
  readonly equationDisplay: string;
  readonly categoryLabel: string;
  readonly isTwoBodyStationary: boolean;
  readonly reactants: readonly NuclideTerm[];
  readonly products: readonly NuclideTerm[];
  readonly deltaMU: number;
  readonly qMeV: number;
  readonly primaryPeakMeV: number;
  readonly secondaryPeakMeV: number;
  readonly primaryLabel: string;
  readonly secondaryLabel: string;
  readonly betaEndpointMeV?: number;
  readonly peaks: readonly SpectralPeakSpec[];
  readonly explanationVi: string;
}

export interface ConservationCheckResult {
  readonly sumAIn: number;
  readonly sumAOut: number;
  readonly sumZIn: number;
  readonly sumZOut: number;
  readonly conservedA: boolean;
  readonly conservedZ: boolean;
}

export function verifyReactionConservation(
  reaction: Pick<McaReactionCase, "reactants" | "products">,
): ConservationCheckResult {
  const sumAIn = reaction.reactants.reduce((acc, r) => acc + r.A, 0);
  const sumAOut = reaction.products.reduce((acc, p) => acc + p.A, 0);
  const sumZIn = reaction.reactants.reduce((acc, r) => acc + r.Z, 0);
  const sumZOut = reaction.products.reduce((acc, p) => acc + p.Z, 0);
  return {
    sumAIn,
    sumAOut,
    sumZIn,
    sumZOut,
    conservedA: sumAIn === sumAOut,
    conservedZ: sumZIn === sumZOut,
  };
}

export function computeMassDefectAndQ(
  reactantMassesU: readonly number[],
  productMassesU: readonly number[],
): {
  readonly massInU: number;
  readonly massOutU: number;
  readonly deltaMU: number;
  readonly qMeV: number;
} {
  const massInU = reactantMassesU.reduce((a, b) => a + b, 0);
  const massOutU = productMassesU.reduce((a, b) => a + b, 0);
  const deltaMU = Number((massInU - massOutU).toFixed(6));
  const qMeV = Number((deltaMU * MEV_PER_U).toFixed(6));
  return { massInU, massOutU, deltaMU, qMeV };
}

/**
 * Two-body alpha decay kinematics from a stationary parent nucleus A -> (A-4) + 4He:
 * p_alpha + p_daughter = 0 => 4 * K_alpha = (A - 4) * K_daughter, K_alpha + K_daughter = Q
 */
export function computeAlphaDecayRecoilKinematics(
  qMeV: number,
  parentMassNumberA: number,
): {
  readonly kAlphaMeV: number;
  readonly kDaughterMeV: number;
  readonly sumKMeV: number;
  readonly momentumBalanceResidual: number;
} {
  if (parentMassNumberA <= 4 || qMeV < 0) {
    throw new RangeError("Số khối hạt mẹ A phải > 4 và Q >= 0.");
  }
  const daughterA = parentMassNumberA - 4;
  const kAlphaMeV = (qMeV * daughterA) / parentMassNumberA;
  const kDaughterMeV = (qMeV * 4) / parentMassNumberA;
  return {
    kAlphaMeV,
    kDaughterMeV,
    sumKMeV: kAlphaMeV + kDaughterMeV,
    momentumBalanceResidual: Math.abs(4 * kAlphaMeV - daughterA * kDaughterMeV),
  };
}

/** General two-body stationary breakup into fragments (A1, A2): A1 * K1 = A2 * K2 */
export function computeTwoBodyBreakupKinematics(
  qMeV: number,
  a1: number,
  a2: number,
): {
  readonly k1MeV: number;
  readonly k2MeV: number;
  readonly momentumResidual: number;
} {
  const totalA = a1 + a2;
  const k1MeV = (qMeV * a2) / totalA;
  const k2MeV = (qMeV * a1) / totalA;
  return {
    k1MeV,
    k2MeV,
    momentumResidual: Math.abs(a1 * k1MeV - a2 * k2MeV),
  };
}

function buildReactionCases(): Readonly<Record<McaReactionCaseId, McaReactionCase>> {
  // 1. Po-210 -> Pb-206 + He-4
  const poMass = computeMassDefectAndQ([209.982873], [205.974465, 4.002603]);
  const poKin = computeAlphaDecayRecoilKinematics(poMass.qMeV, 210);

  // 2. Ra-226 -> Rn-222 + He-4
  const raMass = computeMassDefectAndQ([226.02541], [222.017578, 4.002603]);
  const raKin = computeAlphaDecayRecoilKinematics(raMass.qMeV, 226);

  // 3. B-10 + n -> Li-7 + He-4
  const b10Mass = computeMassDefectAndQ([10.012937, 1.008665], [7.016003, 4.002603]);
  const b10Kin = computeTwoBodyBreakupKinematics(b10Mass.qMeV, 4, 7);

  // 4. Co-60 -> Ni-60 + e- + anti-nu_e + 2 gamma
  const coMass = computeMassDefectAndQ([59.933817], [59.930786, 0, 0, 0]);

  return {
    po210_alpha: {
      id: "po210_alpha",
      shortTitle: "Phân rã α của ²¹⁰Po (SGK B25)",
      equationDisplay: "²¹⁰₈₄Po → ²⁰⁶₈₂Pb + ⁴₂He",
      categoryLabel: "Phân rã α hai hạt · Giật lùi hạt nhân con",
      isTwoBodyStationary: true,
      reactants: [{ symbol: "²¹⁰₈₄Po", nameVi: "Poloni-210", A: 210, Z: 84, massU: 209.982873 }],
      products: [
        { symbol: "⁴₂He", nameVi: "Hạt α (Heli-4)", A: 4, Z: 2, massU: 4.002603 },
        { symbol: "²⁰⁶₈₂Pb", nameVi: "Chì-206 giật lùi", A: 206, Z: 82, massU: 205.974465 },
      ],
      deltaMU: poMass.deltaMU,
      qMeV: Number(poMass.qMeV.toFixed(3)),
      primaryPeakMeV: Number(poKin.kAlphaMeV.toFixed(3)),
      secondaryPeakMeV: Number(poKin.kDaughterMeV.toFixed(3)),
      primaryLabel: "K_α (⁴₂He trên PIPS)",
      secondaryLabel: "K_Pb (²⁰⁶₈₂Pb giật lùi)",
      peaks: [
        {
          id: "po_alpha",
          label: "Đỉnh K_α ≈ 5,304 MeV",
          detector: "PIPS",
          energyMeV: poKin.kAlphaMeV,
          fwhmKeV: 38,
          weight: 0.72,
        },
        {
          id: "po_recoil",
          label: "Đỉnh giật lùi K_Pb ≈ 0,103 MeV",
          detector: "PIPS",
          energyMeV: poKin.kDaughterMeV,
          fwhmKeV: 28,
          weight: 0.28,
        },
      ],
      explanationVi:
        "Hạt mẹ ²¹⁰Po đứng yên: động lượng bảo toàn p_α = p_Pb ⇒ K_α = (206/210)·Q ≈ 5,304 MeV mang 98,1% năng lượng, còn ²⁰⁶Pb giật lùi ngược chiều với K_Pb = (4/210)·Q ≈ 0,103 MeV.",
    },

    ra226_alpha: {
      id: "ra226_alpha",
      shortTitle: "Phân rã α của ²²⁶Ra → ²²²Rn",
      equationDisplay: "²²⁶₈₈Ra → ²²²₈₆Rn + ⁴₂He",
      categoryLabel: "Phân rã α hai hạt · Khí hiếm phóng xạ Radon",
      isTwoBodyStationary: true,
      reactants: [{ symbol: "²²⁶₈₈Ra", nameVi: "Radi-226", A: 226, Z: 88, massU: 226.02541 }],
      products: [
        { symbol: "⁴₂He", nameVi: "Hạt α (Heli-4)", A: 4, Z: 2, massU: 4.002603 },
        { symbol: "²²²₈₆Rn", nameVi: "Radon-222 giật lùi", A: 222, Z: 86, massU: 222.017578 },
      ],
      deltaMU: raMass.deltaMU,
      qMeV: Number(raMass.qMeV.toFixed(3)),
      primaryPeakMeV: Number(raKin.kAlphaMeV.toFixed(3)),
      secondaryPeakMeV: Number(raKin.kDaughterMeV.toFixed(3)),
      primaryLabel: "K_α (⁴₂He trên PIPS)",
      secondaryLabel: "K_Rn (²²²₈₆Rn giật lùi)",
      peaks: [
        {
          id: "ra_alpha",
          label: "Đỉnh K_α ≈ 4,785 MeV",
          detector: "PIPS",
          energyMeV: raKin.kAlphaMeV,
          fwhmKeV: 38,
          weight: 0.74,
        },
        {
          id: "ra_recoil",
          label: "Đỉnh giật lùi K_Rn ≈ 0,086 MeV",
          detector: "PIPS",
          energyMeV: raKin.kDaughterMeV,
          fwhmKeV: 26,
          weight: 0.26,
        },
      ],
      explanationVi:
        "Hạt nhân ²²⁶Ra phân rã tạo hạt α (K_α = 222/226 · Q ≈ 4,785 MeV) và hạt nhân khí ²²²Rn giật lùi (K_Rn = 4/226 · Q ≈ 0,086 MeV).",
    },

    b10_neutron_alpha: {
      id: "b10_neutron_alpha",
      shortTitle: "Phản ứng ¹⁰B + n → ⁷Li + α",
      equationDisplay: "¹⁰₅B + ¹₀n → ⁷₃Li + ⁴₂He",
      categoryLabel: "Phản ứng hạt nhân kích thích bởi neutron nhiệt",
      isTwoBodyStationary: true,
      reactants: [
        { symbol: "¹⁰₅B", nameVi: "Boron-10", A: 10, Z: 5, massU: 10.012937 },
        { symbol: "¹₀n", nameVi: "Neutron nhiệt (K≈0)", A: 1, Z: 0, massU: 1.008665 },
      ],
      products: [
        { symbol: "⁴₂He", nameVi: "Hạt α (Heli-4)", A: 4, Z: 2, massU: 4.002603 },
        { symbol: "⁷₃Li", nameVi: "Liti-7 bay ngược", A: 7, Z: 3, massU: 7.016003 },
      ],
      deltaMU: b10Mass.deltaMU,
      qMeV: Number(b10Mass.qMeV.toFixed(3)),
      primaryPeakMeV: Number(b10Kin.k1MeV.toFixed(3)),
      secondaryPeakMeV: Number(b10Kin.k2MeV.toFixed(3)),
      primaryLabel: "K_α (⁴₂He = 7/11·Q)",
      secondaryLabel: "K_Li (⁷₃Li = 4/11·Q)",
      peaks: [
        {
          id: "b10_alpha",
          label: "Đỉnh K_α ≈ 1,776 MeV",
          detector: "PIPS",
          energyMeV: b10Kin.k1MeV,
          fwhmKeV: 42,
          weight: 0.54,
        },
        {
          id: "b10_li7",
          label: "Đỉnh K_Li ≈ 1,015 MeV",
          detector: "PIPS",
          energyMeV: b10Kin.k2MeV,
          fwhmKeV: 44,
          weight: 0.46,
        },
      ],
      explanationVi:
        "Neutron nhiệt (động năng không đáng kể) bị ¹⁰B bắt giữ tạo hạt nhân hợp phần ¹¹B* vỡ thành hai mảnh bay ngược chiều: 4·K_α = 7·K_Li và K_α + K_Li = Q ≈ 2,791 MeV.",
    },

    co60_beta_gamma: {
      id: "co60_beta_gamma",
      shortTitle: "Phân rã β⁻ – γ của ⁶⁰Co (SGK B25)",
      equationDisplay: "⁶⁰₂₇Co → ⁶⁰₂₈Ni + ⁰₋₁e + ν̄_e + γ₁ + γ₂",
      categoryLabel: "Phổ β⁻ liên tục & 2 vạch γ nối tiếp trên HPGe",
      isTwoBodyStationary: false,
      reactants: [{ symbol: "⁶⁰₂₇Co", nameVi: "Cobalt-60", A: 60, Z: 27, massU: 59.933817 }],
      products: [
        { symbol: "⁶⁰₂₈Ni", nameVi: "Niken-60 bền", A: 60, Z: 28, massU: 59.930786 },
        { symbol: "⁰₋₁e", nameVi: "Hạt β⁻ (electron)", A: 0, Z: -1, massU: 0 },
        { symbol: "ν̄_e", nameVi: "Phản neutrino", A: 0, Z: 0, massU: 0 },
        { symbol: "2γ", nameVi: "Hai phôtôn γ nối tiếp", A: 0, Z: 0, massU: 0 },
      ],
      deltaMU: coMass.deltaMU,
      qMeV: Number(coMass.qMeV.toFixed(3)),
      primaryPeakMeV: 1.332,
      secondaryPeakMeV: 1.173,
      primaryLabel: "Đỉnh γ₂ (HPGe 1,332 MeV)",
      secondaryLabel: "Đỉnh γ₁ (HPGe 1,173 MeV)",
      betaEndpointMeV: 0.318,
      peaks: [
        {
          id: "co60_gamma2",
          label: "Đỉnh γ₂ = 1,332 MeV",
          detector: "HPGe",
          energyMeV: 1.332,
          fwhmKeV: 24,
          weight: 0.42,
        },
        {
          id: "co60_gamma1",
          label: "Đỉnh γ₁ = 1,173 MeV",
          detector: "HPGe",
          energyMeV: 1.173,
          fwhmKeV: 24,
          weight: 0.42,
        },
      ],
      explanationVi:
        "Do có phản neutrino ν̄_e chia sẻ động năng, phổ β⁻ trải liên tục tới E_β,max = 0,318 MeV; hạt nhân con ⁶⁰Ni** phát nối tiếp 2 phôtôn γ sắc nét ở 1,173 MeV và 1,332 MeV (tổng 0,318 + 1,173 + 1,332 = 2,823 MeV = Q).",
    },
  };
}

export const MCA_REACTION_CASES: Readonly<Record<McaReactionCaseId, McaReactionCase>> =
  buildReactionCases();

export function energyMeVToChannel(energyMeV: number): number {
  const ch = Math.round((energyMeV * 1000) / MCA_KEV_PER_CHANNEL);
  return clampParameter(ch, 0, MCA_CHANNEL_COUNT - 1);
}

export interface ChamberKinematicsTrack {
  readonly x: number;
  readonly y: number;
  readonly z: number;
  readonly vx: number;
  readonly vy: number;
  readonly vz: number;
  readonly maxDist: number;
  readonly role: "ejectile" | "recoil" | "gamma";
}

export interface McaSpectrumStateData {
  readonly caseId: McaReactionCaseId;
  readonly acquiring: boolean;
  readonly totalEvents: number;
  readonly cursorChannel: number;
  readonly adcPulseSec: number;
  readonly bins: readonly McaChannelBin[];
  readonly tracks: readonly ChamberKinematicsTrack[];
}

export type McaSpectrumAction =
  | { readonly type: "select_case"; readonly caseId: McaReactionCaseId }
  | { readonly type: "set_cursor_channel"; readonly channel: number }
  | { readonly type: "jump_to_peak"; readonly which: "primary" | "secondary" }
  | { readonly type: "burst_events"; readonly count: number }
  | { readonly type: "toggle_acquiring" }
  | { readonly type: "clear_spectrum" }
  | { readonly type: "reset_all" };

function createEmptyCounts(): number[] {
  return new Array<number>(MCA_CHANNEL_COUNT).fill(0);
}

function countsToBins(counts: readonly number[]): McaChannelBin[] {
  return counts.map((c, ch) => ({
    channel: ch,
    energyKeV: ch * MCA_KEV_PER_CHANNEL,
    counts: c,
  }));
}

function accumulateEventsIntoCounts(
  counts: number[],
  reaction: McaReactionCase,
  eventCount: number,
  rng: SeededRng,
): void {
  for (let e = 0; e < eventCount; e++) {
    if (reaction.id === "co60_beta_gamma") {
      // Sample either beta- continuum (0..318 keV) or one of the two HPGe photopeaks
      const u = rng.next();
      let sampledKeV: number;
      if (u < 0.24) {
        // Beta Fermi-like bell continuum between 0 and 318 keV
        const bFrac = 0.5 * (rng.next() + rng.next());
        sampledKeV = bFrac * 318;
      } else if (u < 0.62) {
        sampledKeV = rng.gaussian(1173, 11);
      } else {
        sampledKeV = rng.gaussian(1332, 11);
      }
      const ch = clampParameter(Math.round(sampledKeV / MCA_KEV_PER_CHANNEL), 0, MCA_CHANNEL_COUNT - 1);
      counts[ch] += 1;
      continue;
    }

    // Discrete two-body charged-particle peaks
    const u = rng.next();
    let accW = 0;
    let chosen = reaction.peaks[0];
    for (const pk of reaction.peaks) {
      accW += pk.weight;
      if (u <= accW) {
        chosen = pk;
        break;
      }
    }
    const sigmaKeV = chosen.fwhmKeV / 2.355;
    const sampledKeV = rng.gaussian(chosen.energyMeV * 1000, sigmaKeV);
    const ch = clampParameter(Math.round(sampledKeV / MCA_KEV_PER_CHANNEL), 0, MCA_CHANNEL_COUNT - 1);
    counts[ch] += 1;
  }
}

/** 3D Vacuum Chamber center on bench */
export const MCA_CHAMBER_POS_3D = { x: -0.95, y: 1.18, z: 0 } as const;

export function createMcaSpectrumEngine(
  seed = 20260253,
): PhysicsEngine<McaSpectrumStateData, McaSpectrumAction> {
  let rng: SeededRng = createSeededRng(seed);

  const buildCaseState = (caseId: McaReactionCaseId, prefillEvents = 240): McaSpectrumStateData => {
    const reaction = MCA_REACTION_CASES[caseId];
    const counts = createEmptyCounts();
    if (prefillEvents > 0) {
      accumulateEventsIntoCounts(counts, reaction, prefillEvents, rng);
    }
    return {
      caseId,
      acquiring: true,
      totalEvents: prefillEvents,
      cursorChannel: energyMeVToChannel(reaction.primaryPeakMeV),
      adcPulseSec: 0,
      bins: countsToBins(counts),
      tracks: [],
    };
  };

  const initialState: PhysicsState<McaSpectrumStateData> = {
    clock: 0,
    running: true,
    data: buildCaseState("po210_alpha", 240),
  };

  return {
    initialState,

    step(state, deltaTime) {
      const dt = clampSimulationDt(deltaTime);
      if (!state.running || dt <= 0) return state;

      const d = state.data;
      const reaction = MCA_REACTION_CASES[d.caseId];

      // Advance back-to-back flight tracks in vacuum chamber
      const nextTracks: ChamberKinematicsTrack[] = [];
      for (const tr of d.tracks) {
        const nx = tr.x + tr.vx * dt;
        const ny = tr.y + tr.vy * dt;
        const nz = tr.z + tr.vz * dt;
        const distFromFoil = Math.hypot(
          nx - MCA_CHAMBER_POS_3D.x,
          ny - MCA_CHAMBER_POS_3D.y,
          nz - MCA_CHAMBER_POS_3D.z,
        );
        if (distFromFoil <= tr.maxDist) {
          nextTracks.push({ ...tr, x: nx, y: ny, z: nz });
        }
      }

      if (!d.acquiring) {
        return {
          clock: state.clock + dt,
          running: state.running,
          data: {
            ...d,
            adcPulseSec: Math.max(0, d.adcPulseSec - dt),
            tracks: nextTracks,
          },
        };
      }

      // Spawn realistic coincidence pairs & accumulate live MCA counts
      const newEvents = rng.poisson(dt * 32);
      let nextBins = d.bins;
      if (newEvents > 0) {
        const mutableCounts = d.bins.map((b) => b.counts);
        accumulateEventsIntoCounts(mutableCounts, reaction, newEvents, rng);
        nextBins = countsToBins(mutableCounts);

        // Emit visual back-to-back kinematics pair from thin reaction foil
        if (nextTracks.length < 72) {
          const dy = rng.range(-0.16, 0.16);
          const dz = rng.range(-0.16, 0.16);
          // Fast light ejectile -> +X (Silicon PIPS)
          nextTracks.push({
            x: MCA_CHAMBER_POS_3D.x + 0.03,
            y: MCA_CHAMBER_POS_3D.y,
            z: MCA_CHAMBER_POS_3D.z,
            vx: 3.4,
            vy: dy * 2.2,
            vz: dz * 2.2,
            maxDist: 0.72,
            role: "ejectile",
          });
          // Strictly opposite recoil daughter OR gamma into -X (Recoil PIPS / HPGe)
          nextTracks.push({
            x: MCA_CHAMBER_POS_3D.x - 0.03,
            y: MCA_CHAMBER_POS_3D.y,
            z: MCA_CHAMBER_POS_3D.z,
            vx: reaction.id === "co60_beta_gamma" ? -4.2 : -1.25,
            vy: -dy * (reaction.id === "co60_beta_gamma" ? 2.5 : 0.9),
            vz: -dz * (reaction.id === "co60_beta_gamma" ? 2.5 : 0.9),
            maxDist: 0.72,
            role: reaction.id === "co60_beta_gamma" ? "gamma" : "recoil",
          });
        }
      }

      return {
        clock: state.clock + dt,
        running: state.running,
        data: {
          ...d,
          totalEvents: d.totalEvents + newEvents,
          adcPulseSec: newEvents > 0 ? 0.09 : Math.max(0, d.adcPulseSec - dt),
          bins: nextBins,
          tracks: nextTracks,
        },
      };
    },

    dispatch(state, action) {
      const d = state.data;
      const reaction = MCA_REACTION_CASES[d.caseId];

      switch (action.type) {
        case "select_case":
          rng = createSeededRng(seed);
          return {
            ...state,
            data: buildCaseState(action.caseId, 240),
          };
        case "set_cursor_channel":
          return {
            ...state,
            data: {
              ...d,
              cursorChannel: clampParameter(Math.round(action.channel), 0, MCA_CHANNEL_COUNT - 1),
            },
          };
        case "jump_to_peak": {
          const targetMeV =
            action.which === "primary" ? reaction.primaryPeakMeV : reaction.secondaryPeakMeV;
          return {
            ...state,
            data: { ...d, cursorChannel: energyMeVToChannel(targetMeV) },
          };
        }
        case "burst_events": {
          const addCount = clampParameter(Math.round(action.count), 1, 5000);
          const mutableCounts = d.bins.map((b) => b.counts);
          accumulateEventsIntoCounts(mutableCounts, reaction, addCount, rng);
          return {
            ...state,
            data: {
              ...d,
              totalEvents: d.totalEvents + addCount,
              adcPulseSec: 0.14,
              bins: countsToBins(mutableCounts),
            },
          };
        }
        case "toggle_acquiring":
          return { ...state, data: { ...d, acquiring: !d.acquiring } };
        case "clear_spectrum": {
          const empty = createEmptyCounts();
          return {
            ...state,
            data: { ...d, totalEvents: 0, bins: countsToBins(empty), tracks: [] },
          };
        }
        case "reset_all":
          rng = createSeededRng(seed);
          return {
            clock: 0,
            running: true,
            data: buildCaseState(d.caseId, 240),
          };
      }
    },

    reset() {
      rng = createSeededRng(seed);
      return {
        clock: 0,
        running: true,
        data: buildCaseState("po210_alpha", 240),
      };
    },
  };
}
