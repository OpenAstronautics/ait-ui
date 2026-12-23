import type { ComponentPropsWithoutRef, Key, ReactNode } from "react";
import { PanelResizeHandle } from "./panels.js";

const minimumWidth = 48;
const maximumWidth = 960;
const defaultWidth = 160;

export type ColumnWidthLimits = {
  min?: number;
  max?: number;
  fallback?: number;
};

function safeWidth(value: number | undefined, fallback: number) {
  if (value === undefined || !Number.isFinite(value)) return fallback;
  return Math.min(4096, Math.max(1, Math.round(value)));
}

export function constrainColumnWidth(width: number | undefined, limits: ColumnWidthLimits = {}): number {
  const min = safeWidth(limits.min, minimumWidth);
  const max = Math.max(min, safeWidth(limits.max, maximumWidth));
  const requested = safeWidth(width, safeWidth(limits.fallback, defaultWidth));
  return Math.min(max, Math.max(min, requested));
}

export type DataGridColumn<Row> = Readonly<{
  id: string;
  header: ReactNode;
  renderCell: (row: Row) => ReactNode;
  width?: number;
  minWidth?: number;
  maxWidth?: number;
  wrap?: boolean;
  rowHeader?: boolean;
}>;

type GridDataAttributes = { [Name in `data-${string}`]?: string | number | boolean };
type GridPartProps<Element extends "table" | "tr" | "td"> =
  Omit<ComponentPropsWithoutRef<Element>, "children"> & GridDataAttributes;

export type DataGridProps<Row> = {
  rows: readonly Row[];
  columns: readonly DataGridColumn<Row>[];
  getRowKey: (row: Row) => Key;
  ariaLabel: string;
  className?: string;
  tableProps?: GridPartProps<"table">;
  getRowProps?: (row: Row) => GridPartProps<"tr">;
  getCellProps?: (row: Row, column: DataGridColumn<Row>) => GridPartProps<"td">;
};

export function DataGrid<Row>({
  rows, columns, getRowKey, ariaLabel, className, tableProps, getRowProps, getCellProps,
}: DataGridProps<Row>) {
  const widths = columns.map(column => constrainColumnWidth(column.width, {
    min: column.minWidth,
    max: column.maxWidth,
  }));
  const tableWidth = widths.reduce((sum, width) => sum + width, 0);
  return (
    <div className={["ait-ui-grid-region", className].filter(Boolean).join(" ")}
      tabIndex={0} role="region" aria-label={ariaLabel}>
      <table {...tableProps} className={["ait-ui-grid", tableProps?.className].filter(Boolean).join(" ")}
        aria-label={tableProps?.["aria-label"] ?? ariaLabel} style={{ ...tableProps?.style, width: tableWidth }}>
        <colgroup>
          {columns.map((column, index) => <col key={column.id} style={{ width: widths[index] }} />)}
        </colgroup>
        <thead>
          <tr>
            {columns.map(column => <th key={column.id} scope="col">{column.header}</th>)}
          </tr>
        </thead>
        <tbody>
          {rows.map(row => (
            <tr {...getRowProps?.(row)} key={getRowKey(row)}>
              {columns.map(column => {
                const Cell = column.rowHeader ? "th" : "td";
                return <Cell {...getCellProps?.(row, column)} key={column.id}
                  scope={column.rowHeader ? "row" : undefined} data-ait-ui-wrap={column.wrap ? "" : undefined}>
                  <div className="ait-ui-grid__cell">{column.renderCell(row)}</div>
                </Cell>;
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export type ColumnResizeHandleProps = {
  label: string;
  width: number;
  limits?: ColumnWidthLimits;
  onChange: (width: number) => void;
  onPreview?: (width: number) => void;
  onReset?: () => void;
  step?: number;
  className?: string;
  title?: string;
};

export function ColumnResizeHandle({
  label, width, limits, onChange, onPreview, onReset, step = 16, className, title,
}: ColumnResizeHandleProps) {
  return <PanelResizeHandle label={label} value={constrainColumnWidth(width, limits)}
    min={constrainColumnWidth(1, limits)} max={constrainColumnWidth(4096, limits)}
    step={step} onChange={onPreview ?? onChange} onCommit={onPreview ? onChange : undefined}
    onReset={onReset} title={title} className={["ait-ui-column-resize", className].filter(Boolean).join(" ")} />;
}
