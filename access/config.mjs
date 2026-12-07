export const workspaces = Object.freeze({
  colo: 'Colocation',
  neocloud: 'Neocloud',
  'btm-power': 'BTM Power',
  projects: 'Projects',
});

export const day = 86_400;
export const guestLifetime = 7 * day;
export const ownerLifetime = 8 * 3_600;
export const activityDays = 90;

export const now = () => Math.floor(Date.now() / 1000);
