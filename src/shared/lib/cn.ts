import { createCn } from 'cn/config';

const customFontSizes = ['4xs', '3xs', '2xs', 'footnote', 'subhead', 'body'];

export const cn = createCn({
  extend: { classGroups: { 'font-size': [{ text: customFontSizes }] } },
});
