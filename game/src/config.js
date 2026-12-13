// Mistfall Harbor — data tables: species, fishing spots, gear and the day's phases.
// Every name, price and preference here is original to this game.

export const VIEW = { w: 1200, h: 750, sceneW: 902, waterY: 438 };
export const SEASON_DAYS = 7;
export const SEASON_GOAL = 1800; // coins earned across the season to win the harbor cup

export const PHASES = [
  { id: 'dawn', name: 'Dawn', from: 5, sky: ['#2b3a67', '#e88ca0', '#ffd9a0'], sun: '#ffb37a', sunY: 372, water: ['#3d6e8f', '#173a52'], light: 0.75 },
  { id: 'morning', name: 'Morning', from: 9, sky: ['#7ec8e3', '#cdeffd', '#fff3d6'], sun: '#fff2b0', sunY: 120, water: ['#4fa3c4', '#1d5a78'], light: 1 },
  { id: 'dusk', name: 'Dusk', from: 16, sky: ['#3a2b5c', '#c65d7b', '#ffb36b'], sun: '#ff9e5e', sunY: 386, water: ['#46648c', '#1b3350'], light: 0.8 },
  { id: 'night', name: 'Night', from: 20, sky: ['#0b1026', '#1c2a4a', '#2e4468'], sun: '#f4f1de', sunY: 110, water: ['#24425e', '#0d2036'], light: 0.55 },
];

export function phaseForHour(hour) {
  let found = PHASES[0];
  for (const p of PHASES) if (hour >= p.from) found = p;
  return found;
}

export const SPOTS = [
  { id: 'reeds', name: 'Reed Shallows', unlock: 1, depth: 'Shallow', blurb: 'Calm water, eager small fish.', hue: '#7fb069' },
  { id: 'pier', name: 'Old Pier', unlock: 1, depth: 'Mid', blurb: 'Pilings hide ambush hunters.', hue: '#c98f4e' },
  { id: 'channel', name: 'Deep Channel', unlock: 2, depth: 'Deep', blurb: 'Heavy fish ride the current.', hue: '#4e7fc9' },
  { id: 'mangrove', name: 'Mangrove Bend', unlock: 3, depth: 'Dark', blurb: 'Rare shadows between the roots.', hue: '#3f9d7a' },
];

// shape: body proportions for the drawn fish; pattern: stripes | spots | bands | plain | glow
export const SPECIES = [
  { id: 'minnow', name: 'Silver Minnow', rarity: 1, kg: [0.1, 0.5], coins: 6, fight: 0.5, spots: ['reeds', 'pier'], times: ['dawn', 'morning', 'dusk'], body: '#c9d6df', belly: '#eef4f7', fin: '#8fb3c7', pattern: 'plain', len: 0.55, deep: 0.32 },
  { id: 'perch', name: 'Reed Perch', rarity: 1, kg: [0.3, 1.2], coins: 14, fight: 0.8, spots: ['reeds', 'mangrove'], times: ['morning', 'dusk'], body: '#7fb069', belly: '#e6f2c9', fin: '#4e7a3a', pattern: 'bands', len: 0.75, deep: 0.45 },
  { id: 'catfish', name: 'Mudwhisker Catfish', rarity: 2, kg: [1.0, 4.5], coins: 34, fight: 1.1, spots: ['reeds', 'mangrove'], times: ['dusk', 'night'], body: '#5d6d7e', belly: '#aebfd0', fin: '#3d4c5c', pattern: 'plain', len: 1.05, deep: 0.38, whiskers: true },
  { id: 'bream', name: 'Golden Bream', rarity: 2, kg: [0.5, 2.0], coins: 30, fight: 0.9, spots: ['pier', 'reeds'], times: ['dawn', 'morning'], body: '#e8b64c', belly: '#fbe8b8', fin: '#c98a2d', pattern: 'spots', len: 0.8, deep: 0.52 },
  { id: 'pike', name: 'Pier Pike', rarity: 2, kg: [1.2, 5.0], coins: 46, fight: 1.4, spots: ['pier', 'channel'], times: ['dawn', 'dusk'], body: '#4e7a5a', belly: '#d9e8c9', fin: '#2f5240', pattern: 'spots', len: 1.25, deep: 0.3, teeth: true },
  { id: 'eel', name: 'Lantern Eel', rarity: 3, kg: [0.8, 3.0], coins: 72, fight: 1.3, spots: ['mangrove', 'pier'], times: ['night'], body: '#3a4a7a', belly: '#8fd8d2', fin: '#7a5ac9', pattern: 'glow', len: 1.15, deep: 0.36 },
  { id: 'koi', name: 'Ember Koi', rarity: 3, kg: [1.5, 4.0], coins: 88, fight: 1.2, spots: ['reeds', 'mangrove'], times: ['dawn', 'dusk'], body: '#f2ede4', belly: '#ffffff', fin: '#e86a4e', pattern: 'spots', len: 0.95, deep: 0.42 },
  { id: 'sturgeon', name: 'Channel Sturgeon', rarity: 3, kg: [4, 14], coins: 120, fight: 1.8, spots: ['channel'], times: ['morning', 'dusk'], body: '#6d7f8c', belly: '#d5dee5', fin: '#46545f', pattern: 'bands', len: 1.45, deep: 0.36 },
  { id: 'ray', name: 'Moon Ray', rarity: 4, kg: [3, 9], coins: 165, fight: 1.7, spots: ['channel', 'mangrove'], times: ['night', 'dawn'], body: '#8a7fc9', belly: '#e6e0ff', fin: '#5d4ea8', pattern: 'glow', len: 1.3, deep: 0.55, ray: true },
  { id: 'tuna', name: 'Harbor Tuna', rarity: 4, kg: [6, 22], coins: 210, fight: 2.2, spots: ['channel'], times: ['morning'], body: '#2d5a8c', belly: '#cfe6f5', fin: '#e8b64c', pattern: 'stripes', len: 1.5, deep: 0.44 },
  { id: 'ghost', name: 'Ghost Carp', rarity: 5, kg: [2, 7], coins: 320, fight: 2.0, spots: ['mangrove'], times: ['night'], body: '#e8f4f2', belly: '#ffffff', fin: '#a8d8d0', pattern: 'glow', len: 1.2, deep: 0.46 },
  { id: 'king', name: 'Mistfall King', rarity: 5, kg: [10, 30], coins: 520, fight: 2.8, spots: ['channel', 'mangrove'], times: ['dawn'], body: '#274156', belly: '#f2d492', fin: '#c94e6d', pattern: 'stripes', len: 1.7, deep: 0.5, crown: true },
];

export const RARITY = ['', 'Common', 'Uncommon', 'Rare', 'Epic', 'Legendary'];
export const RARITY_COLOR = ['', '#b8c4cc', '#7fb069', '#4e9fc9', '#b07fc9', '#ffb36b'];

export const GEAR = [
  { id: 'rod1', kind: 'rod', name: 'Bamboo Rod', price: 0, stat: 'Cast 26 m · gentle bend', cast: 26, control: 1 },
  { id: 'rod2', kind: 'rod', name: 'Harbor Rod', price: 160, stat: 'Cast 34 m · steadier aim', cast: 34, control: 1.25 },
  { id: 'rod3', kind: 'rod', name: 'Mistfall Rod', price: 420, stat: 'Cast 44 m · feather control', cast: 44, control: 1.55 },
  { id: 'line1', kind: 'line', name: 'Twine Line', price: 0, stat: 'Tension cap 100', cap: 100 },
  { id: 'line2', kind: 'line', name: 'Braided Line', price: 140, stat: 'Tension cap 118 · slower snap', cap: 118 },
  { id: 'line3', kind: 'line', name: 'Silksteel Line', price: 380, stat: 'Tension cap 140 · forgiving', cap: 140 },
  { id: 'lure1', kind: 'lure', name: 'Bread Crumb', price: 0, stat: 'Honest bites', bite: 1, rare: 1 },
  { id: 'lure2', kind: 'lure', name: 'Glow Shrimp', price: 120, stat: 'Faster bites · rarer fish', bite: 1.35, rare: 1.5 },
  { id: 'lure3', kind: 'lure', name: 'Moon Moth', price: 340, stat: 'Quick bites · legends stir', bite: 1.7, rare: 2.2 },
];

export function gearById(id) { return GEAR.find((g) => g.id === id); }
export function speciesById(id) { return SPECIES.find((s) => s.id === id); }
