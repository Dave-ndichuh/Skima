import type { CurriculumPackage, TrackId } from '../types/domain';
import { KICD_PACKAGES } from './kicdPackages';
import { TERTIARY_PACKAGES } from './tertiaryPackages';

export const ALL_CURRICULUM_PACKAGES: CurriculumPackage[] = [
  ...KICD_PACKAGES,
  ...TERTIARY_PACKAGES,
];

export function getPackagesByTrack(track: TrackId): CurriculumPackage[] {
  return ALL_CURRICULUM_PACKAGES.filter((p) => p.track === track);
}

export function getPackageById(id: string): CurriculumPackage | undefined {
  return ALL_CURRICULUM_PACKAGES.find((p) => p.id === id);
}
