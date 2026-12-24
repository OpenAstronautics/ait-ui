import { useEffect, useState, type CSSProperties } from "react";
import { createRoot } from "react-dom/client";
import {
  AIPanel, BottomPanel, ColumnResizeHandle, CommandBar, DataGrid, MenuBar, Sidebar,
  StatusBar, ThemeScope, TitleBar, Workbench, WorkbenchHeader, readAppearance, useCommandShortcuts, writeAppearance,
  type AppearanceDensity, type AppearancePolicy, type CommandMenu, type DataGridColumn, type Theme,
} from "@ait/ait-ui";
import "@ait/ait-ui/styles.css";
import "./gallery.css";

const labels = {
  en: {
    heading: "Shared workbench", intro: "Component gallery with synthetic inspection data",
    language: "Language", light: "Light", dark: "Dark", system: "System",
    theme: "Theme", density: "Density", compact: "Compact", comfortable: "Comfortable", spacious: "Spacious", native: "Simulated native",
    browser: "Browser", surface: "Surface", settings: "Gallery settings", actions: "Workbench commands",
    file: "File", openFile: "Open workspace", reset: "Reset status", blocked: "Unavailable command", close: "Request close", languages: ["English", "简体中文"],
    win: "Workbench preview", sessions: "Inspection sets", queued: "Synthetic queue", active: "R-74 / Review",
    id: "Signal", message: "Observation", status: "Status", view: "Show", grid: "Inspection results",
    run: "All checks passed", notes: "Activity", assistant: "Optional notes", toggleNotes: "Notes panel",
    ready: "Ready", requested: "Close requested", opened: "File command invoked",
    drag: "Drag intent recorded", gap: "None observed", explain: "Notes remain available in the browser and native preview.",
    summary: "Summary", log: "Log", hidePanel: "Toggle inspection panel", history: "Open inspection notes",
    toggleSessions: "Toggle inspection sets", resizeSessions: "Resize inspection sets", resizeColumn: "Resize observation column",
    clear: "Clear row selection", showSummary: "Show inspection summary",
  },
  zh: {
    heading: "共享工作台", intro: "组件示例使用合成检查数据",
    language: "语言", light: "浅色", dark: "深色", system: "系统",
    theme: "主题", density: "密度", compact: "紧凑", comfortable: "适中", spacious: "宽松", native: "原生模拟",
    browser: "浏览器", surface: "界面", settings: "示例设置", actions: "工作台命令",
    file: "文件", openFile: "打开工作区", reset: "重置状态", blocked: "不可用命令", close: "请求关闭", languages: ["English", "简体中文"],
    win: "工作台预览", sessions: "检查集合", queued: "合成任务队列", active: "R-74 / 复核",
    id: "信号", message: "观测记录", status: "状态", view: "查看", grid: "检查结果",
    run: "全部检查通过", notes: "活动", assistant: "可选备注", toggleNotes: "备注面板",
    ready: "就绪", requested: "已请求关闭", opened: "已执行文件命令",
    drag: "已记录拖动意图", gap: "未发现问题", explain: "浏览器与原生模拟界面均可查看备注。",
    summary: "摘要", log: "日志", hidePanel: "切换检查面板", history: "打开检查备注",
    toggleSessions: "切换检查集合", resizeSessions: "调整检查集合宽度", resizeColumn: "调整观测记录列宽",
    clear: "清除行选择", showSummary: "查看检查摘要",
  },
} as const;

type DisplayMessage = "ready" | "requested" | "opened" | "drag";
type GalleryMenu = "open" | "unavailable" | "reset";
type InspectionTab = "summary" | "log";

const appearanceKey = "ait-ui.gallery.appearance.v1";
const appearancePolicy: AppearancePolicy = {
  themes: ["light", "dark", "system"],
  densities: ["compact", "comfortable", "spacious"],
  defaults: { theme: "light", density: "comfortable" },
};

const rows = [
  { id: "Q-07", en: "Input validation completed. Synthetic item has no operational effect.", zh: "输入验证完成，合成样例无实际业务影响。" },
  { id: "Q-11", en: "A_very_long_unbroken_observation_value_that_must_wrap_inside_its_assigned_column_at_each_density_without_forcing_the_grid_wider.", zh: "较长检查记录在固定列宽内连续换行。检查结果仅用于演示键盘焦点和主题行为。" },
  { id: "Q-18", en: "Round-trip comparison completed.\nThe line break is retained in the report.", zh: "往返比较完成。\n保留报告的换行。" },
] as const;

function Gallery() {
  const [lang, setLang] = useState<keyof typeof labels>("en");
  const [appearance, setAppearance] = useState(() => readAppearance(localStorage, appearanceKey, appearancePolicy));
  const [native, setNative] = useState(false);
  const [notes, setNotes] = useState(false);
  const [notesExpanded, setNotesExpanded] = useState(true);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [sidebarWidth, setSidebarWidth] = useState(168);
  const [columnWidth, setColumnWidth] = useState(232);
  const [bottomOpen, setBottomOpen] = useState(true);
  const [bottomTab, setBottomTab] = useState<InspectionTab>("summary");
  const [message, setMessage] = useState<DisplayMessage>("ready");
  const [selected, setSelected] = useState<string>();
  const text = labels[lang];
  const menus: readonly CommandMenu<GalleryMenu>[] = [
    { id: "file", label: text.file, commands: [
      { id: "open", label: text.openFile, shortcut: "Alt+Shift+O" },
      { id: "unavailable", label: text.blocked, disabled: true },
    ] },
    { id: "view", label: text.view, commands: [{ id: "reset", label: text.reset }] },
  ];
  const chooseMenu = (id: GalleryMenu) => {
    if (id === "open") setMessage("opened");
    if (id === "reset") setMessage("ready");
  };
  useCommandShortcuts({ commands: menus.flatMap(menu => menu.commands),
    shortcuts: [{ id: "open", key: "o", alt: true, shift: true }],
    onCommand: chooseMenu });

  useEffect(() => { document.documentElement.lang = lang === "zh" ? "zh-CN" : lang; }, [lang]);
  useEffect(() => { writeAppearance(localStorage, appearanceKey, appearance); }, [appearance]);
  const columns: readonly DataGridColumn<typeof rows[number]>[] = [
    { id: "key", header: text.id, width: 94, rowHeader: true, renderCell: row => row.id },
    { id: "observation", header: <>{text.message}<ColumnResizeHandle label={text.resizeColumn}
      width={columnWidth} limits={{ min: 112, max: 360 }} onChange={setColumnWidth} onReset={() => setColumnWidth(232)} /></>,
    width: columnWidth, wrap: true, renderCell: row => row[lang] },
    { id: "status", header: text.status, width: 126, renderCell: () => text.gap },
    {
      id: "action", header: text.view, width: 100, renderCell: row => (
        <button type="button" aria-label={text.view + " " + row.id} onClick={() => {
          setSelected(row.id);
          setBottomTab("summary");
          setBottomOpen(true);
        }}>{text.view}</button>
      ),
    },
  ];

  return (
    <ThemeScope theme={appearance.theme} density={appearance.density} className="gallery">
      <main className="gallery__content">
        <header className="gallery__header">
          <p>AIT UI Gallery</p>
          <h1>{text.heading}</h1>
          <p>{text.intro}</p>
        </header>
        <div className="gallery__settings" role="group" aria-label={text.settings}>
          <label>{text.language}
            <select value={lang} onChange={event => setLang(event.currentTarget.value === "zh" ? "zh" : "en")}>
              <option value="en">{text.languages[0]}</option><option value="zh">{text.languages[1]}</option>
            </select>
          </label>
          <label>{text.theme}
            <select value={appearance.theme} onChange={event => {
              const theme = event.currentTarget.value as Theme;
              setAppearance(previous => ({ ...previous, theme }));
            }}>
              <option value="light">{text.light}</option><option value="dark">{text.dark}</option><option value="system">{text.system}</option>
            </select>
          </label>
          <label>{text.density}
            <select value={appearance.density} onChange={event => {
              const density = event.currentTarget.value as AppearanceDensity;
              setAppearance(previous => ({ ...previous, density }));
            }}>
              <option value="comfortable">{text.comfortable}</option><option value="compact">{text.compact}</option>
              <option value="spacious">{text.spacious}</option>
            </select>
          </label>
          <label>{text.surface}
            <select value={native ? "native" : "browser"} onChange={event => setNative(event.currentTarget.value === "native")}>
              <option value="browser">{text.browser}</option><option value="native">{text.native}</option>
            </select>
          </label>
        </div>
        <Workbench className="gallery__workbench"
          style={{ "--ait-ui-sidebar-width": `${sidebarCollapsed ? 68 : sidebarWidth + 24}px` } as CSSProperties}
          labels={{
          activity: text.actions, workspace: text.grid, aiPanel: text.assistant,
        }}
          titleBar={
            <TitleBar title={text.win}
              dragAttributes={native ? { className: "gallery-native-preview" } : undefined}
              onDragStart={native ? event => { if (event.button === 0) setMessage("drag"); } : undefined}
              leading={<MenuBar menus={menus} ariaLabel={text.actions} onCommand={chooseMenu} />}
              actions={native ? <button type="button" onClick={() => setMessage("requested")}>{text.close}</button> : undefined}
            />
          }
          activity={<CommandBar commands={[{ id: "notes", label: text.toggleNotes, pressed: notes }]}
            ariaLabel={text.toggleNotes} onCommand={() => setNotes(open => !open)} />}
          sidebar={<Sidebar label={text.sessions} heading={!sidebarCollapsed ? <strong>{text.sessions}</strong> : undefined}
            collapsed={sidebarCollapsed} onCollapsedChange={setSidebarCollapsed} toggleLabel={text.toggleSessions}
            toggleContent={<span aria-hidden="true">{sidebarCollapsed ? "»" : "«"}</span>}
            width={sidebarWidth} collapsedWidth={44}
            resize={{ label: text.resizeSessions, value: sidebarWidth, min: 120, max: 260, onChange: setSidebarWidth }}>
            <p>{text.active}</p><p>{text.queued}</p>
          </Sidebar>}
          workspace={<>
            <WorkbenchHeader className="gallery__grid-header" aria-label={text.grid}
              leading={<h2>{text.active}</h2>}
              actions={<CommandBar commands={[
                { id: "summary", label: text.showSummary }, { id: "clear", label: text.clear, disabled: !selected },
                { id: "notes", label: text.history, pressed: notes },
              ]} ariaLabel={text.actions} onCommand={id => {
                if (id === "clear") setSelected(undefined);
                if (id === "summary") { setBottomTab("summary"); setBottomOpen(true); }
                if (id === "notes") setNotes(open => !open);
              }} />}
            />
            <DataGrid rows={rows} columns={columns} getRowKey={row => row.id} ariaLabel={text.grid}
              getRowProps={row => ({ className: row.id === selected ? "gallery__selected-row" : undefined })} />
          </>}
          bottomPanel={<BottomPanel<InspectionTab> label={text.notes} tabs={[
            { id: "summary", label: text.summary, content: <p aria-live="polite">{selected ?? text.run}</p> },
            { id: "log", label: text.log, content: <p>{text.queued}</p> },
          ]} activeTab={bottomTab} onTabChange={setBottomTab} open={bottomOpen} onOpenChange={setBottomOpen}
            toggleLabel={text.hidePanel} />}
          statusBar={<StatusBar ariaLabel={text.status} live="polite" end={<span>0.1.1</span>}>{text[message]}</StatusBar>}
          aiPanel={notes ? <AIPanel label={text.assistant} open={notesExpanded} onOpenChange={setNotesExpanded}
            toggleLabel={text.assistant} context={<p>{text.active}</p>}><p>{text.explain}</p></AIPanel> : undefined}
        />
      </main>
    </ThemeScope>
  );
}

const mount = document.getElementById("gallery");
if (!mount) throw new Error("Gallery mount is missing");
createRoot(mount).render(<Gallery />);
