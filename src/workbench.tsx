import type { ComponentPropsWithRef, ComponentPropsWithoutRef, CSSProperties, PointerEventHandler, ReactNode } from "react";
import type { AppearanceDensity, Theme } from "./appearance.js";

export type { Density, Theme } from "./appearance.js";
export { CommandBar } from "./commands.js";
export type { Command, CommandBarProps } from "./commands.js";

function classes(owned: string, supplied?: string) {
  return supplied ? owned + " " + supplied : owned;
}

export type ThemeTokens = Partial<Record<`--ait-ui-${string}`, string>>;

export type ThemeScopeProps = ComponentPropsWithRef<"div"> & {
  theme: Theme;
  density: AppearanceDensity;
  tokens?: ThemeTokens;
};

export function ThemeScope({ theme, density, className, style, tokens, ...attributes }: ThemeScopeProps) {
  return <div {...attributes} className={classes("ait-ui-scope", className)}
    style={tokens ? { ...tokens, ...style } as CSSProperties : style}
    data-ait-ui-theme={theme} data-ait-ui-density={density} />;
}

type DragAttributes = Omit<ComponentPropsWithoutRef<"div">, "children" | "onPointerDown"> & {
  "data-tauri-drag-region"?: boolean;
};

export type TitleBarProps = Omit<ComponentPropsWithoutRef<"div">, "title" | "children" | "onDragStart"> & {
  title: ReactNode;
  leading?: ReactNode;
  actions?: ReactNode;
  onDragStart?: PointerEventHandler<HTMLDivElement>;
  dragAttributes?: DragAttributes;
};

export function TitleBar({ title, leading, actions, onDragStart, dragAttributes, className, ...attributes }: TitleBarProps) {
  return (
    <div {...attributes} className={classes("ait-ui-titlebar", className)}>
      {leading}
      <div {...dragAttributes} className={classes("ait-ui-titlebar__title", dragAttributes?.className)}
        onPointerDown={onDragStart}>
        {title}
      </div>
      {actions}
    </div>
  );
}

export type StatusBarProps = ComponentPropsWithoutRef<"div"> & {
  start?: ReactNode;
  end?: ReactNode;
  ariaLabel?: string;
  live?: "off" | "polite" | "assertive";
};

export function StatusBar({ children, start, end, ariaLabel, live, className, ...attributes }: StatusBarProps) {
  return (
    <div {...attributes} role={attributes.role ?? (ariaLabel ? "group" : undefined)}
      aria-label={ariaLabel ?? attributes["aria-label"]} className={classes("ait-ui-statusbar", className)}>
      {start}
      <div className="ait-ui-statusbar__message" aria-live={live} aria-atomic={live && live !== "off" ? true : undefined}>
        {children}
      </div>
      {end}
    </div>
  );
}

export type WorkbenchHeaderProps = ComponentPropsWithoutRef<"header"> & {
  leading: ReactNode;
  actions?: ReactNode;
  leadingClassName?: string;
  actionsClassName?: string;
};

export function WorkbenchHeader({
  leading, actions, leadingClassName, actionsClassName, className, children, ...attributes
}: WorkbenchHeaderProps) {
  return <header {...attributes} className={classes("ait-ui-workbench-header", className)}>
    <div className={classes("ait-ui-workbench-header__leading", leadingClassName)}>{leading}</div>
    {actions != null && <div className={classes("ait-ui-workbench-header__actions", actionsClassName)}>{actions}</div>}
    {children}
  </header>;
}

export type WorkbenchLabels = Partial<Record<"activity" | "sidebar" | "workspace" | "bottomPanel" | "aiPanel", string>>;
export type WorkbenchPart = "title" | "body" | "activity" | "sidebar" | "center" | "workspace" | "bottom" | "ai" | "status";

export type WorkbenchProps = Omit<ComponentPropsWithoutRef<"div">, "children"> & {
  titleBar?: ReactNode;
  activity?: ReactNode;
  sidebar?: ReactNode;
  workspace: ReactNode;
  bottomPanel?: ReactNode;
  statusBar?: ReactNode;
  aiPanel?: ReactNode;
  labels?: WorkbenchLabels;
  partClasses?: Partial<Record<WorkbenchPart, string>>;
  responsive?: "stack" | "keep-rails";
  flush?: boolean;
  workspaceElement?: "section" | "main";
};

export function Workbench({
  titleBar, activity, sidebar, workspace, bottomPanel, statusBar, aiPanel, labels, className,
  partClasses, responsive, flush, workspaceElement: Workspace = "section", ...attributes
}: WorkbenchProps) {
  const part = (name: WorkbenchPart) => classes("ait-ui-workbench__" + name, partClasses?.[name]);
  return (
    <div {...attributes} className={classes("ait-ui-workbench", className)} data-ait-ui-responsive={responsive}
      data-ait-ui-flush={flush || undefined}>
      {titleBar != null && <div className={part("title")}>{titleBar}</div>}
      <div className={part("body")}>
        {activity != null && <nav className={part("activity")} aria-label={labels?.activity}>{activity}</nav>}
        {sidebar != null && <aside className={part("sidebar")} aria-label={labels?.sidebar}>{sidebar}</aside>}
        <div className={part("center")}>
          <Workspace className={part("workspace")} aria-label={labels?.workspace}>{workspace}</Workspace>
          {bottomPanel != null && (
            <section className={part("bottom")} aria-label={labels?.bottomPanel}>{bottomPanel}</section>
          )}
        </div>
        {aiPanel != null && <aside className={part("ai")} aria-label={labels?.aiPanel}>{aiPanel}</aside>}
      </div>
      {statusBar != null && <div className={part("status")}>{statusBar}</div>}
    </div>
  );
}
