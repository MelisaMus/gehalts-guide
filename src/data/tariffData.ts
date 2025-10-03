// TV-L 2025 Tariff Data (West)
// Monthly gross salaries in EUR for different pay grades and experience levels

export interface TariffEntry {
  grade: string;
  label: string;
  stufe1: number;
  stufe2: number;
  stufe3: number;
  stufe4: number;
  stufe5: number;
  stufe6: number;
}

export const TVL_TARIFF_2025: TariffEntry[] = [
  { grade: "E1", label: "E 1", stufe1: 2273, stufe2: 2444, stufe3: 2574, stufe4: 2744, stufe5: 2878, stufe6: 3021 },
  { grade: "E2", label: "E 2", stufe1: 2381, stufe2: 2561, stufe3: 2699, stufe4: 2877, stufe5: 3021, stufe6: 3172 },
  { grade: "E3", label: "E 3", stufe1: 2536, stufe2: 2732, stufe3: 2878, stufe4: 3071, stufe5: 3225, stufe6: 3387 },
  { grade: "E4", label: "E 4", stufe1: 2699, stufe2: 2909, stufe3: 3071, stufe4: 3279, stufe5: 3444, stufe6: 3618 },
  { grade: "E5", label: "E 5", stufe1: 2878, stufe2: 3101, stufe3: 3279, stufe4: 3503, stufe5: 3681, stufe6: 3868 },
  { grade: "E6", label: "E 6", stufe1: 3071, stufe2: 3311, stufe3: 3503, stufe4: 3744, stufe5: 3932, stufe6: 4132 },
  { grade: "E7", label: "E 7", stufe1: 3279, stufe2: 3537, stufe3: 3744, stufe4: 4004, stufe5: 4205, stufe6: 4418 },
  { grade: "E8", label: "E 8", stufe1: 3503, stufe2: 3782, stufe3: 4004, stufe4: 4285, stufe5: 4501, stufe6: 4731 },
  { grade: "E9a", label: "E 9a", stufe1: 3744, stufe2: 4044, stufe3: 4285, stufe4: 4589, stufe5: 4821, stufe6: 5070 },
  { grade: "E9b", label: "E 9b", stufe1: 3932, stufe2: 4245, stufe3: 4501, stufe4: 4821, stufe5: 5068, stufe6: 5331 },
  { grade: "E10", label: "E 10", stufe1: 4132, stufe2: 4461, stufe3: 4731, stufe4: 5070, stufe5: 5331, stufe6: 5609 },
  { grade: "E11", label: "E 11", stufe1: 4418, stufe2: 4771, stufe3: 5070, stufe4: 5431, stufe5: 5708, stufe6: 6007 },
  { grade: "E12", label: "E 12", stufe1: 4731, stufe2: 5107, stufe3: 5431, stufe4: 5819, stufe5: 6117, stufe6: 6437 },
  { grade: "E13", label: "E 13", stufe1: 5070, stufe2: 5477, stufe3: 5819, stufe4: 6235, stufe5: 6557, stufe6: 6900 },
  { grade: "E14", label: "E 14", stufe1: 5431, stufe2: 5870, stufe3: 6235, stufe4: 6686, stufe5: 7030, stufe6: 7397 },
  { grade: "E15", label: "E 15", stufe1: 5819, stufe2: 6292, stufe3: 6686, stufe4: 7173, stufe5: 7544, stufe6: 7939 },
];

// TV-Ärzte 2025 Tariff Data (University Clinics)
// Monthly gross salaries in EUR for different medical grades and experience levels

export const TV_AERZTE_TARIFF_2025: TariffEntry[] = [
  { grade: "AE1", label: "Ä 1 (Assistenzarzt)", stufe1: 5300, stufe2: 5610, stufe3: 5843, stufe4: 6208, stufe5: 6619, stufe6: 6985 },
  { grade: "AE2", label: "Ä 2 (Facharzt)", stufe1: 6985, stufe2: 7427, stufe3: 7752, stufe4: 8236, stufe5: 8773, stufe6: 9256 },
  { grade: "AE3", label: "Ä 3 (Oberarzt)", stufe1: 8352, stufe2: 8876, stufe3: 9265, stufe4: 9845, stufe5: 10488, stufe6: 11066 },
  { grade: "AE4", label: "Ä 4 (Leitender Oberarzt)", stufe1: 10070, stufe2: 10705, stufe3: 11176, stufe4: 11877, stufe5: 12654, stufe6: 13349 },
];

export type TariffType = "TVL" | "AERZTE";

export const getTariffData = (type: TariffType): TariffEntry[] => {
  return type === "TVL" ? TVL_TARIFF_2025 : TV_AERZTE_TARIFF_2025;
};

export const getTariffEntry = (type: TariffType, grade: string): TariffEntry | undefined => {
  const data = getTariffData(type);
  return data.find(entry => entry.grade === grade);
};
