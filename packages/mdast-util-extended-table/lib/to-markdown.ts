import type { Handle } from 'mdast-util-to-markdown';
import { gfmTableToMarkdown } from 'mdast-util-gfm-table';
import type { Options as gfmTableToMarkdownOptions } from 'mdast-util-gfm-table';
import type { Table, TableCell } from './types.js';

export type extendedTableToMarkdownOptions = gfmTableToMarkdownOptions;

function makeColspanCellNode(): TableCell {
  return {
    type: 'tableCell',
    // @ts-ignore
    children: [{ type: 'tableCellColspan', children: [] as string[] }],
  };
}

function makeRowspanCellNode(rowspan: number): TableCell {
  return {
    type: 'tableCell',
    rowspan,
    // @ts-ignore
    children: [{ type: 'tableCellRowspan', children: [] as string[] }],
  };
}

export const extendedTableToMarkdown = (options?: extendedTableToMarkdownOptions) => {
  const tableHandler: Handle = (originalNode: Table, parent, context, safeOptions) => {
    // Markers are inserted into copied rows so that the caller's tree stays reusable.
    const node: Table = {
      ...originalNode,
      children: originalNode.children.map((row) => ({ ...row, children: [...row.children] })),
    };

    for (let i = 1; i < node.children.length; i++) {
      const row = node.children[i];

      let j = 0;
      while (j < row.children.length) {
        j += 1 + expandColspan(node, row.children[j], i, j);
      }
    }

    // Expand every row to physical columns before inserting rowspans into later rows.
    for (let i = 1; i < node.children.length; i++) {
      const row = node.children[i];
      for (let j = 0; j < row.children.length; j++) {
        const cell = row.children[j];
        // Colspan markers precede their cell, so start at its leftmost column.
        expandRowspan(node, cell, i, j - ((cell.colspan ?? 1) - 1));
      }
    }
    return gfmTableToMarkdown(options).handlers!.table!(node, parent, context, safeOptions);
  };

  function expandColspan(table: Table, cell: TableCell, i: number, j: number): number {
    let offsetCol = 0;
    if (cell.colspan == null || cell.colspan <= 1) {
      return offsetCol;
    }
    for (let k = 0; k < cell.colspan - 1; k++) {
      table.children[i].children.splice(j, 0, makeColspanCellNode());
      offsetCol += 1;
    }
    return offsetCol;
  }

  function expandRowspan(table: Table, cell: TableCell, i: number, j: number): void {
    if (cell.rowspan == null || cell.rowspan <= 1) {
      return;
    }
    // Rows further down may still lack markers on the left, so fill only the next row
    // and let its markers carry the remaining span.
    const targetRow = table.children[i + 1];
    for (let l = 0; l < (cell.colspan ? cell.colspan : 1); l++) {
      targetRow.children.splice(j + l, 0, makeRowspanCellNode(cell.rowspan - 1));
    }
  }

  const handleCellColspan: Handle = (_node, _parent, _context) => {
    return '>';
  };

  const handleCellRowspan: Handle = (_node, _parent, _context) => {
    return '^';
  };

  return {
    unsafe: [
      { character: '^', inConstruct: ['tableCell' as const] },
      { character: '>', inConstruct: ['tableCell' as const] },
    ],
    handlers: {
      table: tableHandler,
      tableCellColspan: handleCellColspan,
      tableCellRowspan: handleCellRowspan,
    },
  };
};
