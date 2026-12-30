import {
  MicVocal,
  Guitar,
  Drum,
  KeyboardMusic,
  Box,
  Speaker,
  Mic,
  AudioWaveform,
} from "lucide-react";
import type { Item } from "./model.ts";
export const gear = [
  MicVocal,
  Guitar,
  Guitar,
  Drum,
  KeyboardMusic,
  Box,
  Speaker,
  Mic,
  AudioWaveform,
];
export const names = [
  "Vocal mic",
  "Electric guitar",
  "Bass guitar",
  "Drum kit",
  "Keyboard",
  "DI box",
  "Monitor",
  "Mic stand",
  "Line input",
];
export function kind(a: Item) {
  return (
    a.kind ??
    { "mic-0": 0, "mic-1": 1, "mic-2": 2, "mic-3": 3, "mic-4": 4, "mic-5": 0 }[
      a.id
    ] ??
    8
  );
}
