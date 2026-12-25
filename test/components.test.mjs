import assert from "node:assert/strict";
import { test } from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import {
  AIPanel, BottomPanel, ColumnResizeHandle, CommandBar, DataGrid, MenuBar, Sidebar, StatusBar,
  ThemeScope, TitleBar, Workbench, WorkbenchHeader, constrainColumnWidth, readAppearance, writeAppearance,
} from "@ait/ait-ui";

const markup = (Component, props) => renderToStaticMarkup(createElement(Component, props));

test("title templates keep consumer control slots and explicit native drag attributes", () => {
  const view = markup(TitleBar, {
    title: "Workbench",
    leading: createElement("button", null, "File"),
    actions: createElement("button", null, "Close"),
    dragAttributes: { "data-tauri-drag-region": true, className: "consumer-drag" },
    "aria-label": "Window actions",
  });
  assert.match(view, /aria-label="Window actions".*File.*data-tauri-drag-region="true".*consumer-drag.*Workbench.*Close/);
  assert.doesNotMatch(markup(TitleBar, { title: "Web" }), /data-tauri/);
});

test("theme and density are scoped and leave app labels under consumer control", () => {
  assert.match(markup(ThemeScope, {
    theme: "dark", density: "compact", className: "fixture", lang: "zh-CN", children: "工作台",
  }), /lang="zh-CN".*ait-ui-scope fixture.*data-ait-ui-theme="dark".*data-ait-ui-density="compact".*工作台/);
});

test("commands use keyboard-focusable controls and provide accessible state", () => {
  const view = markup(CommandBar, {
    ariaLabel: "Menu", onCommand: () => assert.fail("render must not execute commands"),
    commands: [
      { id: "open", label: "Open", pressed: true, shortcut: "Control+O", icon: createElement("i", null, "!") },
      { id: "delete", label: "Delete", disabled: true },
    ],
  });
  assert.match(view, /role="group" aria-label="Menu"/);
  assert.match(view, /type="button" aria-pressed="true" aria-keyshortcuts="Control\+O"/);
  assert.match(view, /aria-hidden="true".*Open/);
  assert.match(view, /<button type="button" disabled="">Delete/);
});

test("workbench draws only supplied panels with explicit labels and status", () => {
  const view = markup(Workbench, {
    workspace: "data", sidebar: "history", labels: { workspace: "Workspace", sidebar: "History" },
    statusBar: createElement(StatusBar, { ariaLabel: "Status", children: "Ready", end: "1 / 3" }),
  });
  assert.match(view, /<aside[^>]*aria-label="History">history/);
  assert.match(view, /<section[^>]*aria-label="Workspace">data/);
  assert.match(view, /role="group" aria-label="Status".*Ready.*1 \/ 3/);
  assert.doesNotMatch(view, /ait-ui-workbench__(activity|ai|bottom)/);
});

test("widths have bounded, finite fallback values and preserve donor clamp semantics", () => {
  assert.equal(constrainColumnWidth(32, { min: 64, max: 840 }), 64);
  assert.equal(constrainColumnWidth(250.25, { min: 64, max: 840 }), 250);
  assert.equal(constrainColumnWidth(1000, { min: 64, max: 840 }), 840);
  assert.equal(constrainColumnWidth(NaN, { fallback: 180 }), 180);
  assert.equal(constrainColumnWidth(undefined, { fallback: Infinity }), 160);
  assert.equal(constrainColumnWidth(10, { min: 150, max: 64 }), 150);
});

test("grid uses native table semantics, constrained layout and caller rendering", () => {
  const view = markup(DataGrid, {
    ariaLabel: "Report", rows: [{ id: "A", detail: "LONG TEXT" }], getRowKey: row => row.id,
    columns: [{ id: "notes", header: "Notes", width: 232, wrap: true, renderCell: row => row.detail }],
  });
  assert.match(view, /tabindex="0" role="region" aria-label="Report"/);
  assert.match(view, /<table.*width:232px.*<col style="width:232px"/);
  assert.match(view, /<th scope="col">Notes/);
  assert.match(view, /<td data-ait-ui-wrap="".*LONG TEXT/);
});

test("appearance storage keeps the product's vocabulary and falls back per field", () => {
  const cache = new Map();
  const storage = { getItem: key => cache.get(key), setItem: (key, value) => cache.set(key, value) };
  const policy = { themes: ["nasa", "system"], densities: ["compact", "spacious"],
    defaults: { theme: "system", density: "compact" } };
  assert.deepEqual(readAppearance(null, "sample", policy), policy.defaults);
  assert.equal(writeAppearance(storage, "sample", { theme: "nasa", density: "spacious", extra: "unused" }), true);
  assert.deepEqual(JSON.parse(cache.get("sample")), { theme: "nasa", density: "spacious" });
  assert.deepEqual(readAppearance(storage, "sample", policy), { theme: "nasa", density: "spacious" });
  cache.set("sample", '{"theme":"unknown","density":"spacious"}');
  assert.deepEqual(readAppearance(storage, "sample", policy), { theme: "system", density: "spacious" });
  cache.set("sample", "[1]");
  assert.deepEqual(readAppearance(storage, "sample", policy), policy.defaults);
  cache.set("sample", "{");
  assert.deepEqual(readAppearance(storage, "sample", policy), policy.defaults);
  const unavailable = { getItem() { throw new Error("unavailable"); }, setItem() { throw new Error("unavailable"); } };
  assert.deepEqual(readAppearance(unavailable, "sample", policy), policy.defaults);
  assert.equal(writeAppearance(unavailable, "sample", policy.defaults), false);
});

test("theme supports wide density and product token overrides", () => {
  const view = markup(ThemeScope, { theme: "light", density: "spacious", tokens: { "--ait-ui-accent": "#aa1122" },
    style: { colorScheme: "light" }, children: "Reviewed" });
  assert.match(view, /style="--ait-ui-accent:#aa1122;color-scheme:light"/);
  assert.match(view, /data-ait-ui-density="spacious"/);
});

test("menu has one initial tab stop and translated popup triggers", () => {
  const view = markup(MenuBar, { ariaLabel: "工作区操作", onCommand: () => assert.fail("render cannot dispatch"),
    menus: [
      { id: "file", label: "文件", commands: [{ id: "open", label: "打开" }] },
      { id: "view", label: "显示", commands: [{ id: "zoom", label: "缩放" }] },
    ] });
  assert.match(view, /role="menubar" aria-label="工作区操作"/);
  assert.match(view, /role="menuitem"[^>]*tabindex="0"[^>]*aria-haspopup="menu"[^>]*>文件/);
  assert.match(view, /role="menuitem"[^>]*tabindex="-1"[^>]*aria-haspopup="menu"[^>]*>显示/);
  assert.doesNotMatch(view, />打开|>缩放/);
});

test("layout allows consumer selectors, a primary main and a non-dragging workbench header", () => {
  const view = markup(Workbench, { responsive: "keep-rails", flush: true, workspaceElement: "main",
    partClasses: { workspace: "product-content", body: "product-body" }, labels: { workspace: "Review" },
    workspace: createElement(WorkbenchHeader, { leading: createElement("h1", null, "Current sequence"),
      actions: createElement("button", { type: "button" }, "Export"), actionsClassName: "review-actions" }) });
  assert.match(view, /data-ait-ui-responsive="keep-rails" data-ait-ui-flush="true"/);
  assert.match(view, /<main[^>]*product-content[^>]*aria-label="Review"/);
  assert.match(view, /<header[^>]*ait-ui-workbench-header[^>]*>.*Current sequence.*review-actions.*Export/);
  assert.doesNotMatch(view, /data-tauri-drag-region/);
});

test("controlled panels retain child content and mark collapse, relationships and tab state", () => {
  const sidebar = markup(Sidebar, { label: "History", collapsed: true, collapsedWidth: 49, heading: "History",
    onCollapsedChange: () => {}, toggleLabel: "Open history", children: "Selection" });
  assert.match(sidebar, /--ait-ui-pane-width:49px/);
  assert.match(sidebar, /aria-expanded="false".*Open history.*hidden="">Selection/);
  const bottom = markup(BottomPanel, { label: "Events", activeTab: "latest", onTabChange: () => {},
    tabs: [{ id: "queue", label: "Queue", content: "Waiting", disabled: true },
      { id: "latest", label: "Latest", content: "Completed" }] });
  assert.match(bottom, /role="tablist" aria-label="Events"/);
  assert.match(bottom, /role="tab" disabled=""[^>]*aria-selected="false"/);
  assert.match(bottom, /role="tab"[^>]*aria-selected="true"[^>]*tabindex="0"/);
  assert.match(bottom, /role="tabpanel"[^>]*hidden=""[^>]*>Waiting/);
  const ai = markup(AIPanel, { open: false, label: "Assistant", onOpenChange: () => {},
    toggleLabel: "Open assistant", status: "Disabled", context: "Current task", children: "Context-only region" });
  assert.match(ai, /aria-expanded="false".*hidden=""><div role="status">Disabled.*Current taskContext-only region/);
});

test("grid keeps numeric row headers, caller attributes and bounded resize controls", () => {
  const view = markup(DataGrid, { ariaLabel: "Sheet data", rows: [{ row: 7 }], getRowKey: item => item.row,
    tableProps: { className: "workbook-table", "aria-label": "Sheet A" },
    getRowProps: () => ({ className: "focused-row" }), getCellProps: () => ({ title: "Physical row" }),
    columns: [{ id: "row", header: "Row", rowHeader: true, width: 42, minWidth: 42, renderCell: item => item.row },
      { id: "value", width: 230, header: createElement(ColumnResizeHandle, {
        label: "Resize A", width: 230, limits: { min: 64, max: 840 }, onChange: () => {},
      }), renderCell: () => "Approved" }] });
  assert.match(view, /<table class="ait-ui-grid workbook-table" aria-label="Sheet A" style="width:272px"/);
  assert.match(view, /role="separator" aria-orientation="vertical" aria-label="Resize A" aria-valuemin="64" aria-valuemax="840" aria-valuenow="230"/);
  assert.match(view, /focused-row.*<th title="Physical row" scope="row".*>7<\/div>/);
});

test("desktop skins retain their base scheme",async()=>{
 const {appearanceFor}=await import("../dist/index.js");
 assert.equal(appearanceFor("oled",false).base,"dark");
 assert.equal(appearanceFor("nasa",true).base,"light");
 assert.equal(appearanceFor("system",true).skin,"dark");
});
test("desktop slots and about dialog are product supplied",async()=>{
 const d=await import("../dist/index.js");
 const shell=markup(d.DesktopShell,{title:"Menu",commands:"Tools",left:"Library",right:"Details",children:"Editor",status:"Ready"});
 assert.match(shell,/Menu.*Tools.*Library.*Editor.*Details.*Ready/);
 assert.match(markup(d.AboutPanel,{name:"Example",version:"1.2",edition:"Desktop",facts:[["build","A12"]]}),/Example.*1.2.*A12/);
});

test("detached tools share the caption actions",async()=>{
 const {ToolTitleBar}=await import("../dist/index.js");
 const text=markup(ToolTitleBar,{caption:"Inspector",maximized:true});
 assert.match(text,/Inspector.*data-win="min".*data-win="max".*data-win="close"/);
});

test("theme defaults to system and preserves explicit choices per window",async()=>{
 const {applyDesktopTheme}=await import("../dist/index.js")
 const root={dataset:{}},display={dataset:{}}
 applyDesktopTheme(root,undefined,true);applyDesktopTheme(display,"oled",false)
 assert.equal(root.dataset.skin,"dark");assert.equal(display.dataset.skin,"oled")
 applyDesktopTheme(root,"invalid",false);assert.equal(root.dataset.skin,"light")
 applyDesktopTheme(root,"nasa",true);assert.deepEqual(root.dataset,{theme:"light",skin:"nasa"})
})

import {AssistantPanel,DockTabs} from "../dist/index.js";
test("assistant messages are text and remote controls require explicit permission",()=>{
 const html=renderToStaticMarkup(createElement(AssistantPanel,{labels:{title:"Help"},messages:[{role:"user",text:"<i>unsafe</i>"}]}));
 assert.ok(html.includes("&lt;i&gt;unsafe&lt;/i&gt;"));assert.ok(!html.includes("password"));
 const tabs=renderToStaticMarkup(createElement(DockTabs,{items:[{id:"one",title:"First"}],active:"one",closeLabel:"Close",addLabel:"Add"}));
 assert.ok(tabs.includes('aria-selected="true"'));
});
test("the packaged desktop stylesheet exposes scoped responsive settings primitives", async () => {
  const { readFile } = await import("node:fs/promises");
  const css = await readFile(new URL("../dist/desktop.css", import.meta.url), "utf8");
  assert.match(css, /\.ait-settings\s*\{[^}]*--ait-field-height:\s*32px;[^}]*container:\s*ait-settings \/ inline-size/);
  assert.match(css, /\.ait-settings-grid\s*\{[^}]*repeat\(auto-fit,minmax/);
  assert.match(css, /\.ait-settings-actions\s*\{[^}]*flex-wrap:\s*wrap/);
  assert.match(css, /\.ait-settings-scroll th\s*\{[^}]*position:\s*sticky/);
  assert.match(css, /@container ait-settings /);
});
test("provider picker starts locally, with no credentials or shared context in markup",()=>{
 const options={labels:{title:"Ask",connection:"Connection",local:"Local"},messages:[],allowRemote:true,
   providers:[{id:"cloud",label:"Cloud",endpoint:"https://example.invalid",model:"example"}],
   suggestions:["Review plan"],allowContext:true,contextPreview:"sensitive draft"};
 const html=renderToStaticMarkup(createElement(AssistantPanel,options));
 assert.ok(html.includes("ait-provider")&&html.includes("Cloud")&&html.includes("Review plan"));
 assert.ok(!html.includes("password")&&!html.includes("sensitive draft")&&!html.includes("example.invalid"));
 assert.ok(!renderToStaticMarkup(createElement(AssistantPanel,{...options,allowRemote:false})).includes("Cloud"));
});
