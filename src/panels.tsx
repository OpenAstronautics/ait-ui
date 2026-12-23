import { useId, useRef, useState, type CSSProperties, type PointerEvent, type ReactNode } from "react";

export type PanelResizeHandleProps = {
  label: string;
  value: number;
  min: number;
  max: number;
  onChange: (value: number) => void;
  onCommit?: (value: number) => void;
  onReset?: () => void;
  orientation?: "vertical" | "horizontal";
  step?: number;
  precision?: number;
  unitsPerPixel?: (handle: HTMLElement) => number;
  className?: string;
  title?: string;
  controls?: string;
  children?: ReactNode;
};

type ResizeDrag = { id: number; origin: number; value: number; last: number; ratio: number };

export function PanelResizeHandle({
  label, controls, value, min, max, onChange, onCommit, onReset, orientation = "vertical",
  step = 8, precision = 0, unitsPerPixel, className, title, children,
}: PanelResizeHandleProps) {
  const drag = useRef<ResizeDrag | undefined>(undefined);
  const [dragging, setDragging] = useState(false);
  const horizontal = orientation === "horizontal";
  const coordinate = (event: PointerEvent) => horizontal ? event.clientY : event.clientX;
  const round = 10 ** Math.max(0, Math.min(6, precision));
  const clamp = (next: number) => Math.max(min, Math.min(max, Math.round(next * round) / round));

  function finish(event: PointerEvent<HTMLSpanElement>, commit: boolean) {
    const active = drag.current;
    if (!active || active.id !== event.pointerId) return;
    drag.current = undefined;
    setDragging(false);
    if (event.currentTarget.hasPointerCapture(event.pointerId))
      event.currentTarget.releasePointerCapture(event.pointerId);
    if (commit) onCommit?.(active.last);
    else if (active.last !== active.value) onChange(active.value);
  }

  return <span role="separator" aria-orientation={orientation} aria-label={label} aria-valuemin={min}
    aria-valuemax={max} aria-valuenow={value} aria-controls={controls} tabIndex={0} title={title}
    className={["ait-ui-resize-handle", className].filter(Boolean).join(" ")} data-ait-ui-dragging={dragging || undefined}
    onPointerDown={event => {
      if (event.button !== 0 || drag.current) return;
      const handle = event.currentTarget;
      const ratio = unitsPerPixel?.(handle) ?? 1;
      if (!Number.isFinite(ratio)) return;
      event.preventDefault();
      handle.focus();
      handle.setPointerCapture(event.pointerId);
      drag.current = { id: event.pointerId, origin: coordinate(event), value, last: value, ratio };
      setDragging(true);
    }}
    onPointerMove={event => {
      const active = drag.current;
      if (!active || active.id !== event.pointerId) return;
      const next = clamp(active.value + (coordinate(event) - active.origin) * active.ratio);
      if (active.last === next) return;
      active.last = next;
      onChange(next);
    }}
    onPointerUp={event => finish(event, true)}
    onPointerCancel={event => finish(event, false)}
    onLostPointerCapture={event => finish(event, false)}
    onDoubleClick={onReset}
    onKeyDown={event => {
      const before = horizontal ? "ArrowUp" : "ArrowLeft";
      const after = horizontal ? "ArrowDown" : "ArrowRight";
      if (event.key === "Enter" && onReset) {
        event.preventDefault();
        onReset();
        return;
      }
      if (!["Home", "End", before, after].includes(event.key)) return;
      event.preventDefault();
      const next = clamp(event.key === "Home" ? min : event.key === "End" ? max :
        value + (event.key === after ? step : -step) * (event.shiftKey ? 5 : 1));
      onChange(next);
      onCommit?.(next);
    }}>{children}</span>;
}

export type SidebarProps = {
  label: string;
  heading?: ReactNode;
  children: ReactNode;
  collapsed?: boolean;
  onCollapsedChange?: (collapsed: boolean) => void;
  toggleLabel?: string;
  toggleContent?: ReactNode;
  showContentWhenCollapsed?: boolean;
  resize?: PanelResizeHandleProps;
  className?: string;
  contentClassName?: string;
  headingClassName?: string;
  width?: number;
  collapsedWidth?: number;
};

export function Sidebar({
  label, heading, children, collapsed = false, onCollapsedChange, toggleLabel,
  toggleContent, showContentWhenCollapsed, resize, className, contentClassName, headingClassName,
  width, collapsedWidth,
}: SidebarProps) {
  const id = useId();
  const effective = collapsed ? collapsedWidth : width;
  const style = effective !== undefined && Number.isFinite(effective)
    ? { "--ait-ui-pane-width": Math.min(960, Math.max(0, effective)) + "px" } as CSSProperties
    : undefined;
  return <section className={["ait-ui-sidebar", className].filter(Boolean).join(" ")}
    aria-label={label} data-ait-ui-collapsed={collapsed || undefined} style={style}>
    {(heading != null || (toggleLabel && onCollapsedChange)) && <div
      className={["ait-ui-sidebar__heading", headingClassName].filter(Boolean).join(" ")}>
      {heading}
      {toggleLabel && onCollapsedChange && <button type="button" aria-label={toggleLabel}
        aria-expanded={!collapsed} aria-controls={id} onClick={() => onCollapsedChange(!collapsed)}>
        {toggleContent ?? toggleLabel}
      </button>}
    </div>}
    <div id={id} className={["ait-ui-sidebar__content", contentClassName].filter(Boolean).join(" ")}
      hidden={collapsed && !showContentWhenCollapsed}>{children}</div>
    {!collapsed && resize && <PanelResizeHandle {...resize} controls={resize.controls ?? id} />}
  </section>;
}

export type PanelTab<Id extends string = string> = Readonly<{
  id: Id;
  label: string;
  content: ReactNode;
  disabled?: boolean;
}>;

export type BottomPanelProps<Id extends string> = {
  label: string;
  tabs: readonly PanelTab<Id>[];
  activeTab: Id;
  onTabChange: (id: Id) => void;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  toggleLabel?: string;
  className?: string;
};

export function BottomPanel<Id extends string>({
  label, tabs, activeTab, onTabChange, open = true, onOpenChange, toggleLabel, className,
}: BottomPanelProps<Id>) {
  const id = useId();
  const enabled = tabs.filter(tab => !tab.disabled);
  const selected = enabled.find(tab => tab.id === activeTab) ?? enabled[0];
  return <section aria-label={label} className={["ait-ui-bottom-panel", className].filter(Boolean).join(" ")}
    data-ait-ui-collapsed={!open || undefined}>
    <div className="ait-ui-bottom-panel__heading">
      <div role="tablist" aria-label={label}>
        {tabs.map((tab, index) => <button type="button" key={tab.id} role="tab" disabled={tab.disabled}
          id={id + "-tab-" + index} aria-selected={selected?.id === tab.id}
          aria-controls={id + "-panel-" + index} tabIndex={selected?.id === tab.id ? 0 : -1}
          onClick={() => {
            onTabChange(tab.id);
            if (!open) onOpenChange?.(true);
          }}
          onKeyDown={event => {
            const { key } = event;
            if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(key)) return;
            event.preventDefault();
            const position = enabled.indexOf(tab);
            const count = enabled.length;
            const next = key === "Home" ? 0 : key === "End" ? count - 1 :
              (position + (key === "ArrowRight" ? 1 : count - 1)) % count;
            const choice = enabled[next];
            const nextIndex = tabs.indexOf(choice);
            event.currentTarget.ownerDocument.getElementById(id + "-tab-" + nextIndex)?.focus();
            onTabChange(choice.id);
          }}>{tab.label}</button>)}
      </div>
      {toggleLabel && onOpenChange && <button type="button" aria-expanded={open} aria-controls={id}
        onClick={() => onOpenChange(!open)}>{toggleLabel}</button>}
    </div>
    <div id={id} hidden={!open}>
      {tabs.map((tab, index) => <div key={tab.id} role="tabpanel" id={id + "-panel-" + index}
        aria-labelledby={id + "-tab-" + index} hidden={selected?.id !== tab.id} tabIndex={0}>
        {tab.content}
      </div>)}
    </div>
  </section>;
}

export type AIPanelProps = {
  label: string;
  open: boolean;
  onOpenChange?: (open: boolean) => void;
  toggleLabel?: string;
  toggleContent?: ReactNode;
  status?: ReactNode;
  context?: ReactNode;
  children?: ReactNode;
  className?: string;
};

export function AIPanel({
  label, open, onOpenChange, toggleLabel, toggleContent, status, context, children, className,
}: AIPanelProps) {
  const id = useId();
  return <section aria-label={label} className={["ait-ui-ai-panel", className].filter(Boolean).join(" ")}
    data-ait-ui-collapsed={!open || undefined}>
    {toggleLabel && onOpenChange && <button type="button" aria-label={toggleLabel}
      aria-expanded={open} aria-controls={id} onClick={() => onOpenChange(!open)}>
      {toggleContent ?? toggleLabel}
    </button>}
    <div id={id} className="ait-ui-ai-panel__content" hidden={!open}>
      {status != null && <div role="status">{status}</div>}
      {context}
      {children}
    </div>
  </section>;
}
