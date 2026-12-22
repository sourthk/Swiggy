// All simulated data lives in campus-data.json (edit that file).
import data from './campus-data.json' with { type: 'json' };

export const DATA = data;
export const BRAND = data.brand;
export const CAMPUS = data.campus;
export const HOST_ID = data.hostId;
export const PEOPLE = data.people;
export const MEMBERS = data.members; // Wing B, the default squad
export const SQUADS = data.squads;
export const POLL = data.poll;
export const DECIDER = data.decider;
export const PAY = data.pay;
export const TAB = data.tab;
export const PLAY = data.play;

export const membersOf = (squad) => (squad?.members || []).map((id) => PEOPLE.find((p) => p.id === id)).filter(Boolean);
