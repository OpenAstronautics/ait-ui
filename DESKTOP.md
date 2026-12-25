# Desktop workbench template

Import the packaged stylesheet once. Keep the editor mounted when hiding a dock.
The workbench accepts React slots or existing DOM nodes. Menus take label, stable action ID and optional shortcut. Product code owns shortcuts, action availability and navigation.

~~~tsx
import {DesktopShell,WindowControls,RecordList,AboutPanel,ThemePicker,appearanceFor} from "@ait/ait-ui";
import "@ait/ait-ui/desktop.css";
const skin = appearanceFor("nasa",false);
document.documentElement.dataset.skin=skin.skin;
document.documentElement.dataset.theme=skin.base;
export function Example(){
 return <DesktopShell title={<><b>File</b>　Project</>} commands="Tools"
   left="Workspace" right="Details" status="Ready">Editor</DesktopShell>
}
~~~

For an existing DOM editor call attachDesktop({root,title,commands,center,panels,status}), showDock(panel,toggle,open) and populateMenu(menu,trigger,rows,run,isDisabled). Pass callbacks to window controls through your own adapter. Use system/light/dark/nasa/oled. The native host decides permissions.

For detached windows mount ToolTitleBar inside a header with class ait-tool-title. Use a frameless native window, provide the title, maximized state and an allowlisted command callback. Keep forms below the 34px header.

Mount one theme per window with applyDesktopTheme(document.documentElement, preference, darkSystem). An empty or obsolete choice follows the OS. Call again when either input changes. Set preference to system to opt back in. Use the resolved skin for accents and the base theme for native controls.

## Assistant dock
Mount one `AssistantPanel` per session. Pass localized labels and plain message text, and compose with
`DockTabs` for multiple conversations. Supply callbacks for send, cancel and clear. Remote and context
controls require explicit opt-in. The application owns the connection and request permissions. Unmount
closed tabs to release credentials. Import desktop.css and use .ait-fit-window on the root, .ait-scroll-body
on its flexible middle section and .ait-actions on the wrapping footer. Set --ait-zoom when scaling the root.
## Settings panes

Place `.ait-settings` on a content region next to navigation. Give the outer region vertical scrolling and a maximum readable width. Use `.ait-settings-stack` for sections, `.ait-settings-block` for a related group and `.ait-settings-grid` for one or two fields per row. Each field needs a visible label. Add `.ait-settings-wide` to long text or roster fields. Use `.ait-settings-check` on checkbox labels and `.ait-settings-actions` for a wrapping group of buttons. Bound the height of long lists with `.ait-settings-scroll` on a table wrapper.

Default fields are 32 CSS pixels high. Labels have a 5 px gap, fields 12 px and sections 16 px. A narrow pane reduces gaps while preserving target sizes. The grid measures remaining content width and collapses when two 13.5 rem fields cannot fit. Never give a form control an expanding row height. Keep the number of sections small and group advanced controls by purpose. Localizations must be tested at narrow, normal and wide sizes. Scope visual overrides to the product layout or CSS custom properties. The host application owns values, validation, persistence and dirty-state policy.
