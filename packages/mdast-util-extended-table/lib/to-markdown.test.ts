import { test, expect } from 'vitest';

import { extendedTableToMarkdown } from './to-markdown.js';
import { gfmTableToMarkdown } from 'mdast-util-gfm-table';
import { toMarkdown } from 'mdast-util-to-markdown';

const compile = (mdast: any) =>
  toMarkdown(mdast, {
    extensions: [gfmTableToMarkdown(), extendedTableToMarkdown()],
  });

test('simple rowspan', () => {
  const mdast = {
    type: 'root',
    children: [
      {
        type: 'table',
        align: [null, null],
        children: [
          {
            type: 'tableRow',
            children: [
              {
                type: 'tableCell',
                children: [{ type: 'text', value: 'a' }],
              },
              {
                type: 'tableCell',
                children: [{ type: 'text', value: 'b' }],
              },
            ],
          },
          {
            type: 'tableRow',
            children: [
              {
                type: 'tableCell',
                rowspan: 2,
                children: [{ type: 'text', value: '1' }],
              },
              {
                type: 'tableCell',
                children: [{ type: 'text', value: '2' }],
              },
            ],
          },
          {
            type: 'tableRow',
            children: [
              {
                type: 'tableCell',
                children: [{ type: 'text', value: '3' }],
              },
            ],
          },
        ],
      },
    ],
  };
  const md = `| a | b |
| - | - |
| 1 | 2 |
| ^ | 3 |
`;
  const result = compile(mdast);
  expect(result).toEqual(md);
});

test('rowspan and colspan', () => {
  const mdast = {
    type: 'root',
    children: [
      {
        type: 'table',
        align: [null, null, null, null],
        children: [
          {
            type: 'tableRow',
            children: [
              {
                type: 'tableCell',
                children: [{ type: 'text', value: 'a' }],
              },
              {
                type: 'tableCell',
                children: [{ type: 'text', value: 'b' }],
              },
              {
                type: 'tableCell',
                children: [{ type: 'text', value: 'c' }],
              },
              {
                type: 'tableCell',
                children: [{ type: 'text', value: 'd' }],
              },
            ],
          },
          {
            type: 'tableRow',
            children: [
              {
                type: 'tableCell',
                rowspan: 3,
                colspan: 3,
                children: [{ type: 'text', value: '1' }],
              },
              {
                type: 'tableCell',
                children: [{ type: 'text', value: '2' }],
              },
            ],
          },
          {
            type: 'tableRow',
            children: [
              {
                type: 'tableCell',
                children: [{ type: 'text', value: '3' }],
              },
            ],
          },
          {
            type: 'tableRow',
            children: [
              {
                type: 'tableCell',
                children: [{ type: 'text', value: '4' }],
              },
            ],
          },
          {
            type: 'tableRow',
            children: [
              {
                type: 'tableCell',
                children: [{ type: 'text', value: '5' }],
              },
              {
                type: 'tableCell',
                children: [{ type: 'text', value: '6' }],
              },
              {
                type: 'tableCell',
                children: [{ type: 'text', value: '7' }],
              },
              {
                type: 'tableCell',
                children: [{ type: 'text', value: '8' }],
              },
            ],
          },
        ],
      },
    ],
  };
  const md = `| a | b | c | d |
| - | - | - | - |
| > | > | 1 | 2 |
| ^ | ^ | ^ | 3 |
| ^ | ^ | ^ | 4 |
| 5 | 6 | 7 | 8 |
`;
  const result = compile(mdast);
  expect(result).toEqual(md);
});

test('escape unsafe', () => {
  const mdast = {
    type: 'root',
    children: [
      {
        type: 'table',
        align: [null, null],
        children: [
          {
            type: 'tableRow',
            children: [
              {
                type: 'tableCell',
                children: [{ type: 'text', value: 'a' }],
              },
              {
                type: 'tableCell',
                children: [{ type: 'text', value: 'b' }],
              },
            ],
          },
          {
            type: 'tableRow',
            children: [
              {
                type: 'tableCell',
                children: [{ type: 'text', value: '^' }],
              },
              {
                type: 'tableCell',
                children: [{ type: 'text', value: '>' }],
              },
            ],
          },
        ],
      },
    ],
  };
  const md = `| a  | b  |
| -- | -- |
| \\^ | \\> |
`;
  const result = compile(mdast);
  expect(result).toEqual(md);
});

test('rowspan after a colspan in the next row', () => {
  const cell = (value: string) => ({ type: 'tableCell', children: [{ type: 'text', value }] });
  const table = {
    type: 'table',
    align: [null, null, null, null],
    children: [
      { type: 'tableRow', children: ['a', 'b', 'c', 'd'].map(cell) },
      {
        type: 'tableRow',
        children: [{ ...cell('1'), colspan: 2 }, { ...cell('2'), rowspan: 2 }, cell('3')],
      },
      { type: 'tableRow', children: [{ ...cell('4'), colspan: 2 }, cell('5')] },
    ],
  };
  expect(compile(table)).toContain('| > | 4 | ^ | 5 |');
});

test('rowspan over 3 rows with another rowspan starting on its left', () => {
  const cell = (value: string) => ({ type: 'tableCell', children: [{ type: 'text', value }] });
  const table = {
    type: 'table',
    align: [null, null, null, null],
    children: [
      { type: 'tableRow', children: ['a', 'b', 'c', 'd'].map(cell) },
      {
        type: 'tableRow',
        children: [cell('1'), cell('2'), { ...cell('3'), rowspan: 3 }, cell('4')],
      },
      { type: 'tableRow', children: [{ ...cell('5'), rowspan: 2 }, cell('6'), cell('7')] },
      { type: 'tableRow', children: [cell('8'), cell('9')] },
    ],
  };
  const result = compile(table);
  expect(result).toContain('| 5 | 6 | ^ | 7 |');
  expect(result).toContain('| ^ | 8 | ^ | 9 |');
});

test('input tree is not modified', () => {
  const cell = (value: string) => ({ type: 'tableCell', children: [{ type: 'text', value }] });
  const table = {
    type: 'table',
    align: [null, null, null],
    children: [
      { type: 'tableRow', children: ['a', 'b', 'c'].map(cell) },
      { type: 'tableRow', children: [{ ...cell('1'), colspan: 2, rowspan: 3 }, cell('2')] },
      { type: 'tableRow', children: [cell('3')] },
      { type: 'tableRow', children: [cell('4')] },
    ],
  };
  const original = structuredClone(table);
  compile(table);
  expect(table).toEqual(original);
});
