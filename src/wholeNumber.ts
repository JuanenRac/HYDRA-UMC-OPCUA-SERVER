// =============================================================================
// HYDRA-UMC OPCUA SERVER - src/wholeNumber.ts
// Copyright (C) 2026 JuanenRac (Electro Hobby 3D) <electrohobby3d@gmail.com>
// GPL-3.0-or-later - see LICENSE
//
// The one way this service reads a whole number from the environment: plain
// ASCII digits only. `Number()` also takes "0x50", "1e3", "80.0", "+80" and " 80 "
// as numbers, so a setting written in another notation would have been read as a
// different value than the text says. Surrounding blanks are ignored; anything
// else is NaN, which every caller already treats as "not a valid number".
// =============================================================================

export function wholeNumber(text: string | undefined): number {
  const trimmed = text?.trim();
  return trimmed !== undefined && /^[0-9]{1,15}$/.test(trimmed) ? Number(trimmed) : Number.NaN;
}
