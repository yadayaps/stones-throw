// MATCH RULES. kills: score that wins; time: seconds; wins: rounds needed in elimination; respawn: seconds
export const MODES = {
  range: { name: 'Target range', respawn: 2 },
  ffa: { name: 'Free-for-all', kills: 20, time: 480, respawn: 3.8 },
  tdm: { name: 'Team deathmatch', teams: true, kills: 40, time: 600, respawn: 3.8 },
  elim: { name: 'Elimination', teams: true, oneLife: true, wins: 4, time: 150 },
};
export const BREAK = 7;   // seconds between rounds
// Bots: react (seconds to notice), turn (speed), err (aim error in radians), head (chance of going for the head)
export const BOTS = [{ name: 'Easy', react: .75, turn: 3.5, err: .07, head: 0 }, { name: 'Normal', react: .42, turn: 6, err: .038, head: .1 }, { name: 'Hard', react: .24, turn: 10, err: .018, head: .3 }];
export const NAMES = ['Dock', 'Marlow', 'Fitch', 'Sable', 'Oakes', 'Brandt', 'Rooke', 'Vance', 'Tully', 'Hale', 'Crane', 'Pike'];
