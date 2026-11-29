import type { MissionDefinition, TrailDefinition } from '@/features/missions/types';
import { navigationMissionsPart1 } from './part1';
import { navigationMissionsPart2 } from './part2';

export const NAVIGATION_TRAIL: TrailDefinition = {
  id: 'navigation-and-files',
  order: 1,
  missions: [...navigationMissionsPart1, ...navigationMissionsPart2],
};

export const ALL_TRAILS: TrailDefinition[] = [
  NAVIGATION_TRAIL,
  { id: 'permissions', order: 2, locked: true, missions: [] },
  { id: 'pipes-and-search', order: 3, locked: true, missions: [] },
  { id: 'processes', order: 4, locked: true, missions: [] },
];

export function getTrailById(trailId: string): TrailDefinition | undefined {
  return ALL_TRAILS.find((trail) => trail.id === trailId);
}

export function getMissionByIds(trailId: string, missionId: string): MissionDefinition | undefined {
  const trail = getTrailById(trailId);
  return trail?.missions.find((m) => m.id === missionId);
}
