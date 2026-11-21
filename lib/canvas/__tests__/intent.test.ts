import { interpretRequest } from '../intent';

describe('interpretRequest', () => {
  it.each([
    ['I want to make a song about my dog', 'create-song'],
    ['can we write a song?', 'create-song'],
    ['sing with me', 'create-song'],
    ['tell me a story', 'create-story'],
    ['make a cartoon', 'create-animation'],
    ['I want to teach Zhorai', 'teach-zhorai'],
    ['learn about animals', 'teach-zhorai'],
  ])('%s → %s', (text, id) => {
    expect(interpretRequest(text)).toEqual({ kind: 'choice', id });
  });

  it.each(['do something with AI', 'what can we do?', 'I want to make something', 'I am bored'])(
    'generic: %s → options',
    (text) => expect(interpretRequest(text)).toEqual({ kind: 'options' })
  );

  it.each(['what is 2+2', 'pizza', '', '   '])('other: %s → unknown', (text) =>
    expect(interpretRequest(text)).toEqual({ kind: 'unknown' })
  );
});
