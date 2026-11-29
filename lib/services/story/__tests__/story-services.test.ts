import { buildStoryUserMessage, mockStoryProvider, parseStoryOutput } from '../index';
import { STORY_LIMITS, validateStoryPageRequest } from '../validation';

describe('parseStoryOutput', () => {
  it('reads the title and page for page 1', () => {
    expect(parseStoryOutput('TITLE: The Shy Dragon\nPAGE:\nOnce upon a time…', true)).toEqual({
      title: 'The Shy Dragon',
      text: 'Once upon a time…',
    });
  });

  it('requires a title on page 1', () => {
    expect(parseStoryOutput('PAGE:\nOnce upon a time…', true)).toBeNull();
  });

  it('ignores a title on later pages and tolerates a missing PAGE label', () => {
    expect(parseStoryOutput('Then the dragon smiled.', false)).toEqual({ title: undefined, text: 'Then the dragon smiled.' });
    expect(parseStoryOutput('TITLE: X\nPAGE:\nThen it flew.', false)).toEqual({ title: undefined, text: 'Then it flew.' });
  });

  it('keeps closing quotes on dialogue but unwraps a fully quoted page', () => {
    expect(parseStoryOutput('PAGE:\nHe paused. "I need a pilot!"', false)?.text).toBe('He paused. "I need a pilot!"');
    expect(parseStoryOutput('PAGE:\n"The sun rose."', false)?.text).toBe('The sun rose.');
  });

  it('rejects empty output', () => {
    expect(parseStoryOutput('PAGE:\n   ', false)).toBeNull();
  });
});

describe('buildStoryUserMessage', () => {
  it('asks for page 1 with a title when there are no pages', () => {
    const msg = buildStoryUserMessage({ prompt: 'a shy dragon', pages: [], isLastPage: false });
    expect(msg).toContain('Story idea: a shy dragon');
    expect(msg).toContain('Write page 1, with a TITLE.');
    expect(msg).not.toContain('Pages so far');
  });

  it('includes every page so far (including edits) and asks for only the next one', () => {
    const msg = buildStoryUserMessage({ prompt: 'a shy dragon', pages: ['One.', 'Two (edited).'], isLastPage: false });
    expect(msg).toContain('Page 1: One.\nPage 2: Two (edited).');
    expect(msg).toContain('Write page 3. No TITLE.');
    expect(msg).not.toContain('LAST page');
  });

  it('asks for an ending on the last page', () => {
    expect(buildStoryUserMessage({ prompt: 'x', pages: ['a'], isLastPage: true })).toContain('LAST page');
  });
});

describe('validateStoryPageRequest', () => {
  it('accepts a prompt with no pages', () => {
    expect(validateStoryPageRequest({ prompt: ' a shy dragon ' })).toEqual({
      ok: true,
      value: { prompt: 'a shy dragon', pages: [] },
    });
  });

  it('rejects bad shapes and empty prompts', () => {
    expect(validateStoryPageRequest(null).ok).toBe(false);
    expect(validateStoryPageRequest({ prompt: '' }).ok).toBe(false);
    expect(validateStoryPageRequest({ prompt: 'x', pages: 'nope' }).ok).toBe(false);
    expect(validateStoryPageRequest({ prompt: 'x', pages: [1] }).ok).toBe(false);
    expect(validateStoryPageRequest({ prompt: 'x', pages: ['  '] }).ok).toBe(false);
  });

  it('enforces length limits and the page cap', () => {
    expect(validateStoryPageRequest({ prompt: 'x'.repeat(STORY_LIMITS.promptMax + 1) }).ok).toBe(false);
    expect(validateStoryPageRequest({ prompt: 'x', pages: ['y'.repeat(STORY_LIMITS.pageMax + 1)] }).ok).toBe(false);
    const full = Array.from({ length: STORY_LIMITS.maxPages }, () => 'page');
    expect(validateStoryPageRequest({ prompt: 'x', pages: full }).ok).toBe(false);
    expect(validateStoryPageRequest({ prompt: 'x', pages: full.slice(1) }).ok).toBe(true);
  });
});

describe('mockStoryProvider', () => {
  it('writes one page at a time, with a title only on page 1', async () => {
    jest.useFakeTimers();
    const first = mockStoryProvider.writePage({ prompt: 'shy dragon', pages: [], isLastPage: false });
    jest.runAllTimers();
    const p1 = await first;
    expect(p1.title).toBeTruthy();
    const second = mockStoryProvider.writePage({ prompt: 'shy dragon', pages: [p1.text], isLastPage: false });
    jest.runAllTimers();
    const p2 = await second;
    expect(p2.title).toBeUndefined();
    expect(p2.text).not.toBe(p1.text);
    jest.useRealTimers();
  });
});
