import { useEffect, useId, useRef, useState } from "react";
import type { KeyboardEvent as ReactKeyboardEvent, ReactNode } from "react";

export type Command<Id extends string = string> = Readonly<{
  id: Id;
  label: string;
  icon?: ReactNode;
  disabled?: boolean;
  pressed?: boolean;
  shortcut?: string;
  title?: string;
  className?: string;
}>;

export type CommandBarProps<Id extends string> = {
  commands: readonly Command<Id>[];
  onCommand: (id: Id) => void;
  ariaLabel: string;
  className?: string;
};

export function CommandBar<Id extends string>({
  commands, onCommand, ariaLabel, className,
}: CommandBarProps<Id>) {
  return (
    <div role="group" aria-label={ariaLabel} className={["ait-ui-commandbar", className].filter(Boolean).join(" ")}>
      {commands.map(command => (
        <button type="button" key={command.id} disabled={command.disabled} aria-pressed={command.pressed}
          className={command.className} title={command.title} aria-keyshortcuts={command.shortcut}
          onClick={() => onCommand(command.id)}>
          {command.icon != null && <span aria-hidden="true">{command.icon}</span>}
          {command.label}
        </button>
      ))}
    </div>
  );
}

export type CommandMenu<Id extends string = string> = Readonly<{
  id: string;
  label: string;
  icon?: ReactNode;
  commands: readonly Command<Id>[];
}>;

export type MenuBarProps<Id extends string> = {
  menus: readonly CommandMenu<Id>[];
  onCommand: (id: Id) => void;
  ariaLabel: string;
  className?: string;
};

type FocusRequest = { menu: string; item?: number };

export function MenuBar<Id extends string>({ menus, onCommand, ariaLabel, className }: MenuBarProps<Id>) {
  const instanceId = useId();
  const root = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState<string>();
  const [open, setOpen] = useState<string>();
  const [focus, setFocus] = useState<FocusRequest>();
  const current = menus.find(menu => menu.id === active) ?? menus[0];
  const triggerId = (index: number) => instanceId + "-trigger-" + index;
  const popupId = (index: number) => instanceId + "-menu-" + index;

  useEffect(() => {
    if (!focus) return;
    const position = menus.findIndex(menu => menu.id === focus.menu);
    if (position < 0) return;
    const document = root.current?.ownerDocument;
    const id = focus.item === undefined ? triggerId(position) : popupId(position) + "-" + focus.item;
    document?.getElementById(id)?.focus();
    setFocus(undefined);
  }, [focus, instanceId, menus]);

  useEffect(() => {
    if (!open) return;
    const element = root.current;
    const document = element?.ownerDocument;
    const dismiss = (event: PointerEvent) => {
      if (event.target instanceof Node && !element?.contains(event.target)) setOpen(undefined);
    };
    document?.addEventListener("pointerdown", dismiss);
    return () => document?.removeEventListener("pointerdown", dismiss);
  }, [open]);

  function show(menu: CommandMenu<Id>, last = false) {
    setActive(menu.id);
    if (!menu.commands.length) {
      setOpen(undefined);
      setFocus({ menu: menu.id });
      return;
    }
    setOpen(menu.id);
    setFocus({ menu: menu.id, item: last ? menu.commands.length - 1 : 0 });
  }

  function close(menu: CommandMenu<Id>, restore: boolean) {
    setOpen(undefined);
    setFocus(restore ? { menu: menu.id } : undefined);
  }

  function moveMenu(key: string, index: number, showItems: boolean) {
    const next = key === "Home" ? 0 : key === "End" ? menus.length - 1 :
      (index + (key === "ArrowRight" ? 1 : menus.length - 1)) % menus.length;
    const menu = menus[next];
    if (showItems) show(menu);
    else {
      setActive(menu.id);
      setFocus({ menu: menu.id });
    }
  }

  function triggerKey(event: ReactKeyboardEvent, menu: CommandMenu<Id>, index: number) {
    const { key } = event;
    if (["ArrowLeft", "ArrowRight", "Home", "End"].includes(key)) {
      event.preventDefault();
      moveMenu(key, index, open !== undefined);
    } else if (key === "ArrowDown" || key === "ArrowUp") {
      event.preventDefault();
      show(menu, key === "ArrowUp");
    } else if (key === "Escape" && open) {
      event.preventDefault();
      close(menu, true);
    }
  }

  function itemKey(event: ReactKeyboardEvent, menu: CommandMenu<Id>, index: number, item: number) {
    const { key } = event;
    if (key === "Escape") {
      event.preventDefault();
      close(menu, true);
      return;
    }
    if (key === "ArrowLeft" || key === "ArrowRight") {
      event.preventDefault();
      moveMenu(key, index, true);
      return;
    }
    if (!["ArrowUp", "ArrowDown", "Home", "End"].includes(key)) return;
    event.preventDefault();
    const count = menu.commands.length;
    const next = key === "Home" ? 0 : key === "End" ? count - 1 :
      (item + (key === "ArrowDown" ? 1 : count - 1)) % count;
    setFocus({ menu: menu.id, item: next });
  }

  return <div ref={root} role="menubar" aria-label={ariaLabel}
    className={["ait-ui-menubar", className].filter(Boolean).join(" ")}
    onBlur={event => {
      if (!event.currentTarget.contains(event.relatedTarget)) {
        setOpen(undefined);
        setFocus(undefined);
      }
    }}>
    {menus.map((menu, index) => {
      const shown = menu.id === open;
      return <div key={menu.id} role="none" className="ait-ui-menubar__group">
        <button type="button" role="menuitem" id={triggerId(index)} tabIndex={menu.id === current?.id ? 0 : -1}
          aria-haspopup="menu" aria-expanded={shown} aria-controls={shown ? popupId(index) : undefined}
          aria-disabled={!menu.commands.length || undefined} onFocus={() => setActive(menu.id)}
          onKeyDown={event => triggerKey(event, menu, index)}
          onClick={() => shown ? close(menu, true) : show(menu)}>
          {menu.icon != null && <span aria-hidden="true">{menu.icon}</span>}{menu.label}
        </button>
        {shown && <div role="menu" id={popupId(index)} aria-labelledby={triggerId(index)}
          className="ait-ui-menubar__popup">
          {menu.commands.map((command, item) => (
            <button type="button" key={command.id} id={popupId(index) + "-" + item} tabIndex={-1}
              role={command.pressed === undefined ? "menuitem" : "menuitemcheckbox"} aria-checked={command.pressed}
              aria-disabled={command.disabled || undefined} aria-keyshortcuts={command.shortcut}
              className={command.className} title={command.title}
              onKeyDown={event => itemKey(event, menu, index, item)}
              onClick={() => {
                if (command.disabled) return;
                close(menu, true);
                onCommand(command.id);
              }}>
              {command.icon != null && <span aria-hidden="true">{command.icon}</span>}
              {command.label}
            </button>
          ))}
        </div>}
      </div>;
    })}
  </div>;
}

export type CommandShortcut<Id extends string = string> = Readonly<{
  id: Id;
  key: string;
  ctrl?: boolean;
  alt?: boolean;
  shift?: boolean;
  meta?: boolean;
}>;

export type CommandShortcutsOptions<Id extends string> = {
  commands: readonly Command<Id>[];
  shortcuts: readonly CommandShortcut<Id>[];
  onCommand: (id: Id) => void;
  enabled?: boolean;
  allowInEditable?: boolean;
  consumeBlocked?: boolean;
  shouldHandle?: (id: Id, event: KeyboardEvent) => boolean;
};

export function useCommandShortcuts<Id extends string>({
  commands, shortcuts, onCommand, enabled = true, allowInEditable = false, consumeBlocked = false, shouldHandle,
}: CommandShortcutsOptions<Id>) {
  useEffect(() => {
    if (!enabled) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.repeat || event.isComposing) return;
      const target = event.target;
      if (!allowInEditable && target instanceof HTMLElement &&
          (target.isContentEditable || target.closest("input, textarea, select, [role=textbox]"))) return;
      const shortcut = shortcuts.find(binding => binding.key.toLowerCase() === event.key.toLowerCase() &&
        Boolean(binding.ctrl) === event.ctrlKey && Boolean(binding.alt) === event.altKey &&
        Boolean(binding.shift) === event.shiftKey && Boolean(binding.meta) === event.metaKey);
      if (!shortcut) return;
      const command = commands.find(item => item.id === shortcut.id);
      if (!command) return;
      if (command.disabled || shouldHandle?.(command.id, event) === false) {
        if (consumeBlocked) event.preventDefault();
        return;
      }
      event.preventDefault();
      onCommand(command.id);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [commands, shortcuts, onCommand, enabled, allowInEditable, consumeBlocked, shouldHandle]);
}
