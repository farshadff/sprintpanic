// Offsets are floor coordinates relative to the target, with an optional delay in seconds.
export const extraAbilities = {
  Farshad: [
    { name: 'Second Wind', description: 'Recover 8 HP and move faster for 3 seconds.', effect: 'recover', radius: 1.35 },
    { name: 'Priority Sweep', description: 'Pressure up to three nearby employees and advance their tickets.', effect: 'sweep', radius: 3.1, delay: .48 },
  ],
  Mahdi: [
    { name: 'Desk Canopy', description: 'Give coworkers near Mahdi one lash block for 6 seconds.', effect: 'guard', radius: 3.7, delay: .45, guard: 6 },
    { name: 'Umbrella Gust', prop: 'paper', description: 'Two overlapping gusts deal 5 damage and daze the CTO.', radius: .95, damage: 5, daze: 1.6, offsets: [[-.7, 0], [.7, 0, .18]] },
  ],
  Ali: [
    { name: 'Coin Scatter', prop: 'gold', description: 'A spread of three coin bursts deals 6 damage.', radius: .65, damage: 6, offsets: [[-.9, .4], [0, -.35], [.9, .4]] },
    { name: 'Margin Call', prop: 'fake', description: 'Deals 4 damage and briefly halves lash power.', radius: 1.45, damage: 4, weak: 2.5 },
  ],
  Neli: [
    { name: 'Pixel Grid', prop: 'monitor', description: 'Four tiles snap shut, dealing 4 damage and slowing the CTO.', radius: .58, damage: 4, slow: 2.2, offsets: [[-.55, -.55], [.55, -.55, .12], [-.55, .55, .24], [.55, .55, .36]] },
    { name: 'Layer Lock', prop: 'laptop', description: 'A tight lock deals 7 damage and briefly halves lash power.', radius: .74, damage: 7, weak: 2, delay: .8 },
  ],
  Mahsa: [
    { name: 'Bug Report', prop: 'bug', description: 'Drops a bug on the CTO that keeps chasing.', effect: 'bug', radius: .72 },
    { name: 'Regression Test', prop: 'bug', description: 'Two checks land on the CTO for 8 damage.', radius: 1.05, damage: 8, offsets: [[0, 0], [0, 0, .55]] },
  ],
  Naser: [
    { name: 'Agenda Slam', prop: 'printer', description: 'A wide impact deals 4 damage and briefly halves lash power.', radius: 1.7, damage: 4, weak: 2.2, delay: .92 },
    { name: 'Meeting Invite', prop: 'laptop', description: 'Deals 5 damage, dazes the CTO and interrupts employees currently working on tickets.', radius: 1.1, damage: 5, daze: 1.4, interrupt: 2 },
  ],
  Soheil: [
    { name: 'Ember Trail', description: 'Three bursts burn the CTO for 7 damage.', radius: .72, damage: 7, offsets: [[0, -.95], [0, 0, .2], [0, .95, .4]] },
    { name: 'Ash Cloud', description: 'Smoke covers the floor for 4 seconds. Touching it deals 3 damage and slows the CTO.', radius: 1.65, damage: 3, slow: 2.8, delay: .88, cloud: 4 },
  ],
  Mahshid: [
    { name: 'Mic Drop', description: 'A precise impact deals 9 damage.', radius: .8, damage: 9, delay: .84 },
    { name: 'Feedback Loop', description: 'Two expanding pulses deal 4 damage and slow the CTO.', radius: 1.22, damage: 4, slow: 1.9, offsets: [[0, 0], [0, 0, .46]] },
  ],
  Naghme: [
    { name: 'Crumb Mine', prop: 'donut', description: 'A giant donut bursts on the CTO for 8 damage.', radius: 1.25, damage: 8, delay: 1.1 },
    { name: 'Pop-Up Storm', prop: 'monitor', description: 'Three pop-ups deal 3 damage and briefly halve lash power.', radius: .7, damage: 3, weak: 2.4, offsets: [[0, -.75], [-.65, .45, .18], [.65, .45, .36]] },
  ],
  Mohadese: [
    { name: 'Snap Lines', description: 'Three snapping guides deal 5 damage and slow the CTO.', radius: .65, damage: 5, slow: 2, offsets: [[-1, 0], [0, 0, .12], [1, 0, .24]] },
    { name: 'Delete Layer', prop: 'keyboard', description: 'A small selection deals 6 damage and briefly halves lash power.', radius: .85, damage: 6, weak: 2.9 },
  ],
  Aidin: [
    { name: 'Double Espresso', prop: 'tea', description: 'A quick splash deals 4 damage and dazes the CTO.', radius: .93, damage: 4, daze: 1.7, delay: .56 },
    { name: 'Rush Order', prop: 'pizza', description: 'Three pizzas land on the CTO for 7 damage.', radius: .74, damage: 7, offsets: [[-.86, -.7], [0, 0, .19], [.86, .7, .38]] },
  ],
};
