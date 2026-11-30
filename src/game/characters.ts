import { CharacterId } from './types';

export interface CharacterVisualSpec {
  id: CharacterId;
  skin: string;
  topColor: string;
  topAccent: string;
  bottomColor: string;
  shawlColor: string | null;
  sareeBorderColor: string | null;
  jerseyNumber: string | null;
  hairColor: string;
  hairStyle:
    | 'bald_fringe'
    | 'bald_clean'
    | 'full_combed'
    | 'short_neat'
    | 'bun'
    | 'spiky'
    | 'fade';
  beardColor: string | null;
  beardStyle: 'none' | 'full_beard' | 'trimmed_beard' | 'mustache';
  hasGlasses: boolean;
  hasTilak: boolean;
  hasWalkingStick: boolean;
  hasPistolWhenChaser: boolean;
}

export const CHARACTER_SPECS: Record<CharacterId, CharacterVisualSpec> = {
  gandhi: {
    id: 'gandhi',
    skin: '#c68642',
    topColor: '#c68642',
    topAccent: '#f1f5f9',
    bottomColor: '#f8fafc',
    shawlColor: '#f1f5f9',
    sareeBorderColor: null,
    jerseyNumber: null,
    hairColor: '#e5e7eb',
    hairStyle: 'bald_fringe',
    beardColor: '#e5e7eb',
    beardStyle: 'mustache',
    hasGlasses: true,
    hasTilak: false,
    hasWalkingStick: true,
    hasPistolWhenChaser: false,
  },
  modi: {
    id: 'modi',
    skin: '#c98e5b',
    topColor: '#f8fafc',
    topAccent: '#f97316',
    bottomColor: '#f1f5f9',
    shawlColor: null,
    sareeBorderColor: null,
    jerseyNumber: null,
    hairColor: '#f1f5f9',
    hairStyle: 'full_combed',
    beardColor: '#f1f5f9',
    beardStyle: 'full_beard',
    hasGlasses: true,
    hasTilak: false,
    hasWalkingStick: false,
    hasPistolWhenChaser: false,
  },
  rahul: {
    id: 'rahul',
    skin: '#d49a6a',
    topColor: '#ffffff',
    topAccent: '#e2e8f0',
    bottomColor: '#1e293b',
    shawlColor: null,
    sareeBorderColor: null,
    jerseyNumber: null,
    hairColor: '#27272a',
    hairStyle: 'short_neat',
    beardColor: '#52525b',
    beardStyle: 'trimmed_beard',
    hasGlasses: false,
    hasTilak: false,
    hasWalkingStick: false,
    hasPistolWhenChaser: false,
  },
  yogi: {
    id: 'yogi',
    skin: '#cc8f57',
    topColor: '#ea580c',
    topAccent: '#fb923c',
    bottomColor: '#c2410c',
    shawlColor: '#f97316',
    sareeBorderColor: null,
    jerseyNumber: null,
    hairColor: '#cc8f57',
    hairStyle: 'bald_clean',
    beardColor: null,
    beardStyle: 'none',
    hasGlasses: false,
    hasTilak: true,
    hasWalkingStick: false,
    hasPistolWhenChaser: false,
  },
  amit: {
    id: 'amit',
    skin: '#ce915d',
    topColor: '#f8fafc',
    topAccent: '#64748b',
    bottomColor: '#f1f5f9',
    shawlColor: null,
    sareeBorderColor: null,
    jerseyNumber: null,
    hairColor: '#cbd5e1',
    hairStyle: 'short_neat',
    beardColor: '#e2e8f0',
    beardStyle: 'full_beard',
    hasGlasses: false,
    hasTilak: false,
    hasWalkingStick: false,
    hasPistolWhenChaser: false,
  },
  mamata: {
    id: 'mamata',
    skin: '#cfa074',
    topColor: '#ffffff',
    topAccent: '#1d4ed8',
    bottomColor: '#f8fafc',
    shawlColor: '#ffffff',
    sareeBorderColor: '#1d4ed8',
    jerseyNumber: null,
    hairColor: '#27272a',
    hairStyle: 'bun',
    beardColor: null,
    beardStyle: 'none',
    hasGlasses: true,
    hasTilak: false,
    hasWalkingStick: false,
    hasPistolWhenChaser: false,
  },
  dhoni: {
    id: 'dhoni',
    skin: '#b97c48',
    topColor: '#1d4ed8',
    topAccent: '#fb923c',
    bottomColor: '#1e3a8a',
    shawlColor: null,
    sareeBorderColor: null,
    jerseyNumber: '7',
    hairColor: '#18181b',
    hairStyle: 'spiky',
    beardColor: '#27272a',
    beardStyle: 'trimmed_beard',
    hasGlasses: false,
    hasTilak: false,
    hasWalkingStick: false,
    hasPistolWhenChaser: false,
  },
  kohli: {
    id: 'kohli',
    skin: '#c88c58',
    topColor: '#1e40af',
    topAccent: '#38bdf8',
    bottomColor: '#172554',
    shawlColor: null,
    sareeBorderColor: null,
    jerseyNumber: '18',
    hairColor: '#171717',
    hairStyle: 'fade',
    beardColor: '#171717',
    beardStyle: 'full_beard',
    hasGlasses: false,
    hasTilak: false,
    hasWalkingStick: false,
    hasPistolWhenChaser: false,
  },
  godse: {
    id: 'godse',
    skin: '#b97b45',
    topColor: '#574636',
    topAccent: '#3f3328',
    bottomColor: '#1c1917',
    shawlColor: null,
    sareeBorderColor: null,
    jerseyNumber: null,
    hairColor: '#171717',
    hairStyle: 'full_combed',
    beardColor: null,
    beardStyle: 'none',
    hasGlasses: false,
    hasTilak: false,
    hasWalkingStick: false,
    hasPistolWhenChaser: true,
  },
};
