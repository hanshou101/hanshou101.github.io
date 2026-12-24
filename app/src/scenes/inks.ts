// 一套版，换墨重印：墨色与机位。
export type V3 = [number, number, number];
export type Ink = { paper: string; lit: string; mid: string; dark: string; far: string; sun: V3; snow: number; mist: [number, number] };
export type Camera = { eye: V3; to: V3; fov?: number; half?: number; stretch?: number };

export const inks: Record<"dawn" | "day" | "dusk" | "night", Ink> = {
  dawn: { paper: "#FCE9DC", lit: "#E8705A", mid: "#6B7397", dark: "#17304F", far: "#C49AA0", sun: [0.8, 0.42, 0.42], snow: 1.25, mist: [0.12, 0.85] },
  day: { paper: "#F6F8F5", lit: "#A9C6BE", mid: "#4F8583", dark: "#1D4552", far: "#CFDDD8", sun: [-0.45, 0.75, 0.48], snow: 1.45, mist: [0.05, 0.7] },
  dusk: { paper: "#F6E0D6", lit: "#D8707A", mid: "#75658F", dark: "#2B2A4E", far: "#A98298", sun: [-0.94, 0.3, 0.16], snow: 1.36, mist: [0.05, 0.62] },
  night: { paper: "#9FB9C4", lit: "#3F6A7D", mid: "#1F4259", dark: "#0E2236", far: "#1E3D53", sun: [-0.4, 0.7, 0.6], snow: 1.3, mist: [0.12, 0.62] },
};

export const cameras: Record<"desktop" | "mobile" | "years" | "night", Camera> = {
  desktop: { eye: [-14.72, 1.46, 8.05], to: [-8.02, 1.5, 0], fov: 35 },
  mobile: { eye: [-13.75, 1.5, 7.6], to: [-7.45, 2.2, 0], fov: 56 },
  years: { eye: [0, 1.5, 20], to: [0, 1.5, 0], half: LXHALF(), stretch: 2.9 },
  night: { eye: [0, 1.55, 20], to: [0, 1.55, 0], half: LXHALF(), stretch: 2.6 },
};
function LXHALF() {
  return 14.65;
}
