export const EMPHASIS_MARK = '\u0000';

export type EmphasisParts = {
  before: string;
  after: string;
};

export function splitAtEmphasis(sentence: string): EmphasisParts {
  const [before = '', after = ''] = sentence.split(EMPHASIS_MARK);

  return { before, after };
}
