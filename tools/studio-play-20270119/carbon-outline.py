"""Prints the table ROWS of play/20270203/carbon-core.js: which 12 mm cells of the flat cloth lie on the seat.

Source: tools/carbon-seat-20261223/source/seat-surface.npz, the published shell's trimmed outline in the cloth's own flat coordinates
(u across from the centre line, v along the spine from the front edge, millimetres; see surface.py there). The two window openings are
left filled: they are cut after the cure, the cloth runs over them. Each row is the right half (the seat is a mirror image): pairs of
first and last cell counted from the centre line. Usage: python carbon-outline.py"""
import os
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
SEAT = os.path.join(HERE, '..', 'carbon-seat-20261223', 'source', 'seat-surface.npz')
CELL, V0, NV, HALF = 12.0, -60.0, 84, 42      # as in the core: cell, first row's lower edge, rows, cells to one side


def inside(p, poly):
    x, y = p[:, 0], p[:, 1]
    hit = np.zeros(len(p), bool)
    for (x0, y0), (x1, y1) in zip(poly, np.roll(poly, -1, 0)):
        if y0 != y1:
            hit ^= ((y0 > y) != (y1 > y)) & (x < (x1 - x0) * (y - y0) / (y1 - y0) + x0)
    return hit


outline = np.load(SEAT)['outline'].astype(float)
u = (np.arange(HALF) + 0.5) * CELL
rows = []
for j in range(NV):
    v = np.full(HALF, V0 + (j + 0.5) * CELL)
    on = inside(np.c_[u, v], outline) & inside(np.c_[-u, v], outline)
    edge = np.flatnonzero(np.diff(np.r_[0, on.astype(int), 0]))
    rows.append([[int(a), int(b) - 1] for a, b in zip(edge[::2], edge[1::2])])
print('[' + ', '.join('[' + ', '.join(f'[{a}, {b}]' for a, b in r) + ']' for r in rows) + ']')
print('cells on the seat:', 2 * sum(b - a + 1 for r in rows for a, b in r))
