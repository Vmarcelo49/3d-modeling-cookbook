/* Finished examples. Plan rows run from back to front, the last row faces the viewer. Letters are rooms, "." is outside. */
module.exports = {
  cottage: { look: 'cottage', style: { flowers: true }, chimney: true, levels: [{ plan: ['AAAB', 'AAAB', '..CC'], doors: [[1, 1, 'front']], arches: [[2, 1, 'right'], [2, 1, 'front']], windows: 'all', roof: 'gable' }] },
  townhouse: { look: 'town', chimney: true, style: { emblem: 'cup' },
    levels: [{ plan: ['AAA', 'AAA'], doors: [[1, 1, 'front']], walls: [[0, 1, 'front', 'wall-shop'], [2, 1, 'front', 'wall-shop']], windows: 'second', place: [{ piece: 'board', cell: [1, 1], side: 'front' }] }, { plan: ['AAA', 'AAA'], repeat: 2 }] },
  keep: { look: 'castle', levels: [{ plan: ['AAAAA', 'ABBBA', 'ABBBA', 'AAAAA'], doors: [[2, 3, 'front'], [2, 2, 'front']], windows: 'none', edge: 'battlement' }, { plan: ['A...A', '.BBB.', '.BBB.', 'A...A'], windows: 'second', edge: 'battlement', roof: 'flat' }, { plan: ['.....', '.BB..', '.BB..', '.....'], roof: 'flat', edge: 'battlement' }] },
  cabin: { look: 'cabin', chimney: true, levels: [{ plan: ['AAA', 'AAA'], doors: [[1, 1, 'front']], windows: 'all', roof: 'gable' }] },
  outpost: { look: 'scifi', levels: [{ plan: ['AAAA', 'AAAA', '.BB.'], doors: [[1, 2, 'front']], arches: [[1, 1, 'front']], windows: 'second', edge: 'railing' }, { plan: ['.AA.', '.AA.', '....'], roof: 'flat', edge: 'parapet' }] },
};
