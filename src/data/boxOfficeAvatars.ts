import { BoxOfficeAvatarId, BoxOfficeAvatarMeta } from '../types/party';

/**
 * Strictly sequential Box-Office Run progression (Tier 1 -> Tier 8).
 * Every stage maps directly to a Tollywood theatrical run milestone so rank order
 * is immediately obvious at a glance.
 */
export const BOX_OFFICE_AVATARS: BoxOfficeAvatarMeta[] = [
  {
    id: 'trailer-cut',
    tier: 1,
    name: 'Trailer Cut',
    milestoneLabel: 'Day 0',
    unlockStreak: 0,
    color: '#96938B',
    glowColor: 'rgba(150, 147, 139, 0.32)',
  },
  {
    id: 'morning-show',
    tier: 2,
    name: 'Morning Show',
    milestoneLabel: '3-day',
    unlockStreak: 3,
    color: '#7EA8BE',
    glowColor: 'rgba(126, 168, 190, 0.35)',
  },
  {
    id: 'week-one',
    tier: 3,
    name: '1st Week',
    milestoneLabel: '7-day',
    unlockStreak: 7,
    color: '#3C91A6',
    glowColor: 'rgba(60, 145, 166, 0.42)',
  },
  {
    id: 'days-25',
    tier: 4,
    name: '25 Days',
    milestoneLabel: '14-day',
    unlockStreak: 14,
    color: '#4FD1C5',
    glowColor: 'rgba(79, 209, 197, 0.42)',
  },
  {
    id: 'days-50',
    tier: 5,
    name: '50 Days',
    milestoneLabel: '30-day',
    unlockStreak: 30,
    color: '#DE7A22',
    glowColor: 'rgba(222, 122, 34, 0.45)',
  },
  {
    id: 'days-100',
    tier: 6,
    name: '100 Days',
    milestoneLabel: '60-day',
    unlockStreak: 60,
    color: '#E2A83B',
    glowColor: 'rgba(226, 168, 59, 0.5)',
  },
  {
    id: 'days-175',
    tier: 7,
    name: '175 Days',
    milestoneLabel: '100-day',
    unlockStreak: 100,
    color: '#F4A261',
    glowColor: 'rgba(244, 162, 97, 0.5)',
  },
  {
    id: 'days-365',
    tier: 8,
    name: 'Industry Hit',
    milestoneLabel: '150-day',
    unlockStreak: 150,
    color: '#FFD166',
    glowColor: 'rgba(255, 209, 102, 0.58)',
  },
];

const AVATAR_MAP = new Map<BoxOfficeAvatarId, BoxOfficeAvatarMeta>(
  BOX_OFFICE_AVATARS.map((a) => [a.id, a])
);

export function getBoxOfficeAvatar(id: BoxOfficeAvatarId): BoxOfficeAvatarMeta {
  return AVATAR_MAP.get(id) ?? BOX_OFFICE_AVATARS[0];
}

export function isAvatarUnlocked(id: BoxOfficeAvatarId, maxStreak: number): boolean {
  const meta = getBoxOfficeAvatar(id);
  return maxStreak >= meta.unlockStreak;
}

export const STUDIO_BOT_PROFILES: Array<{ name: string; avatarId: BoxOfficeAvatarId }> = [
  { name: 'Raju [BOT]', avatarId: 'days-25' },
  { name: 'Sravs [BOT]', avatarId: 'days-50' },
  { name: 'Chinna [BOT]', avatarId: 'week-one' },
  { name: 'Babai [BOT]', avatarId: 'days-100' },
  { name: 'Geetha [BOT]', avatarId: 'morning-show' },
];
