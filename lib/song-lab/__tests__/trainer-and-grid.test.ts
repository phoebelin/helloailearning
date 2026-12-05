import { advance, barsToShow, createTrainer, isTie, practise, probabilities, resetTrainer } from '../trainer';
import { cleanupFrame, compressFrame, gridValue, GRID_COLS, GRID_ROWS, practiseCleanup, practiseCompress, rawGridValues } from '../grid';
import { PRACTICE_WORD_LINES, ROUNDS } from '@/lib/data/song-lab-data';
import { notesOf, guessSpec, writeCodes } from '../planner';

describe('trainer (counting model)', () => {
  it('starts with all guesses equal', () => {
    const t = createTrainer(PRACTICE_WORD_LINES);
    expect(t.phase).toBe('ask');
    expect(isTie(t.before)).toBe(true);
    expect(barsToShow(t)).toHaveLength(4);
  });

  it('check raises the real token and records a result', () => {
    const t = createTrainer(PRACTICE_WORD_LINES);
    const r = advance(t);
    expect(r.phase).toBe('result');
    expect(r.tries).toBe(1);
    expect(r.history).toHaveLength(1);
    const after = probabilities(r, t.item.context)[t.item.truth];
    expect(after).toBeGreaterThan(t.before[t.item.truth]);
    expect(barsToShow(r)).toContain(t.item.truth);
    expect(advance(r).phase).toBe('ask');
  });

  it('gets better with practice and keeps the last 10', () => {
    const t = practise(createTrainer(PRACTICE_WORD_LINES), 200);
    expect(t.tries).toBe(201);
    expect(t.history).toHaveLength(10);
    expect(t.history.filter(Boolean).length).toBeGreaterThanOrEqual(5);
    const r = resetTrainer(t);
    expect(r.tries).toBe(0);
    expect(r.counts).toEqual({});
  });
});

describe('grid', () => {
  const intent = { topic: 'dog' as const };
  const spec = guessSpec(intent, 1);
  const notes = notesOf(writeCodes(spec, 1, intent));

  it('is pure noise at round 0 and follows the tune at the last round', () => {
    const v0 = gridValue(notes, 20, 3, 0, 0, 0);
    expect(v0).toBeGreaterThanOrEqual(0);
    expect(v0).toBeLessThanOrEqual(1);
    const first = notes[0];
    expect(gridValue(notes, 20, 3, first.degree, 0, ROUNDS)).toBeGreaterThan(0.85);
    expect(rawGridValues(notes, 20, 3)).toHaveLength(GRID_ROWS * GRID_COLS);
  });

  it('cleanup practice lowers mistakes', () => {
    const before = cleanupFrame(0, 0.6, 1);
    const after = cleanupFrame(practiseCleanup(0, 100), 0.6, 1);
    expect(after.misses).toBeLessThan(before.misses);
    expect(after.match).toBeGreaterThan(0.95);
  });

  it('compression practice raises the match, but barks stay poor', () => {
    const trained = practiseCompress(0, 100);
    expect(trained).toBeLessThanOrEqual(0.995);
    expect(compressFrame(trained, false).match).toBeGreaterThan(compressFrame(0, false).match);
    expect(compressFrame(trained, true).match).toBeLessThan(compressFrame(trained, false).match);
  });
});
