import assert from "node:assert/strict";
import { once } from "node:events";
import { mkdir, readFile, readdir, writeFile } from "node:fs/promises";
import { createServer } from "node:http";
import { resolve } from "node:path";
import { chromium } from "playwright-core";

const executablePath = process.env.AIT_UI_BROWSER_PATH;
const output = process.env.AIT_UI_GALLERY_EVIDENCE_DIR;
if (!executablePath || !output) {
  throw new Error("Set AIT_UI_BROWSER_PATH and AIT_UI_GALLERY_EVIDENCE_DIR before the browser test");
}
await mkdir(output);
const temporary = resolve(output, "browser-temp");
await mkdir(temporary);
for (const variable of ["TEMP", "TMP", "TMPDIR"]) process.env[variable] = temporary;

const html = new URL("../gallery/dist/index.html", import.meta.url);
const assetDir = new URL("../gallery/dist/assets/", import.meta.url);
const routes = new Map([["/", { file: html, type: "text/html; charset=utf-8" }]]);
for (const name of await readdir(assetDir)) {
  if (!/^[a-zA-Z0-9._-]+\.(css|js)$/.test(name)) continue;
  routes.set("/assets/" + name, {
    file: new URL(name, assetDir),
    type: name.endsWith(".css") ? "text/css; charset=utf-8" : "text/javascript; charset=utf-8",
  });
}

const server = createServer(async (request, response) => {
  const route = routes.get(request.url);
  if (request.method !== "GET" || !route) {
    response.writeHead(404).end();
    return;
  }
  try {
    const bytes = await readFile(route.file);
    response.writeHead(200, { "content-type": route.type, "cache-control": "no-store" }).end(bytes);
  } catch {
    response.writeHead(500).end();
  }
});
server.listen(0, "127.0.0.1");
await once(server, "listening");
const origin = "http://127.0.0.1:" + server.address().port;
const browserVariables = ["SystemRoot", "WINDIR", "SystemDrive", "COMSPEC", "PATH", "PATHEXT",
  "ProgramFiles", "ProgramFiles(x86)", "ProgramW6432", "ProgramData", "DISPLAY", "XAUTHORITY"];
const browserEnvironment = Object.fromEntries(browserVariables
  .filter(name => process.env[name] !== undefined).map(name => [name, process.env[name]]));

let browserServer;
let browser;
let processResult;
const result = { browser: null, checks: [], console_errors: [], outside_requests: [], process: null };

async function context(options) {
  const current = await browser.newContext(options);
  await current.route("**/*", route => {
    const url = route.request().url();
    if (new URL(url).origin === origin) return route.continue();
    result.outside_requests.push(url);
    return route.abort("blockedbyclient");
  });
  return current;
}

const layout = async page => page.locator(".ait-ui-grid").evaluate(table => {
  const grid = table.parentElement;
  const cell = table.querySelector("tbody tr:nth-child(2) [data-ait-ui-wrap] > div");
  const header = table.querySelector("th:nth-child(2)");
  const bar = document.querySelector(".ait-ui-titlebar");
  const workbenchHeading = document.querySelector(".ait-ui-workbench-header h2");
  const heading = workbenchHeading.getBoundingClientRect();
  const theme = document.querySelector(".ait-ui-scope");
  return {
    width: window.innerWidth, scale: window.devicePixelRatio, bar_height: bar.getBoundingClientRect().height,
    cell_height: cell.getBoundingClientRect().height, cell_lines: cell.getBoundingClientRect().height / Number.parseFloat(getComputedStyle(cell).lineHeight),
    column_width: header.getBoundingClientRect().width, wrap: getComputedStyle(cell).whiteSpace,
    grid_scroll: grid.scrollWidth, grid_client: grid.clientWidth, page_width: document.documentElement.scrollWidth,
    theme_color: getComputedStyle(theme).color, background: getComputedStyle(theme).backgroundColor,
    heading_width: heading.width, heading_center: heading.x + heading.width / 2,
  };
});

async function focused(locator) {
  assert.equal(await locator.evaluate(element => element === element.ownerDocument.activeElement), true);
}

const statusText = page => page.locator(".ait-ui-statusbar__message");

try {
  browserServer = await chromium.launchServer({
    executablePath, headless: true, chromiumSandbox: true,
    args: ["--disable-background-networking", "--no-proxy-server"],
    env: { ...browserEnvironment, TEMP: temporary, TMP: temporary, TMPDIR: temporary },
  });
  const owned = browserServer.process();
  processResult = { pid: owned.pid, exit_code: null, signal: null, closed: false };
  owned.once("exit", (code, signal) => {
    processResult.exit_code = code;
    processResult.signal = signal;
    processResult.closed = true;
  });
  browser = await chromium.connect(browserServer.wsEndpoint());
  result.browser = browser.version();

  const wide = await context({ viewport: { width: 1440, height: 920 }, deviceScaleFactor: 1, colorScheme: "light" });
  const page = await wide.newPage();
  page.on("pageerror", error => result.console_errors.push(String(error)));
  await page.goto(origin);
  await page.getByRole("heading", { name: "Shared workbench" }).waitFor();
  assert.equal(await statusText(page).innerText(), "Ready");
  assert.equal(await statusText(page).getAttribute("aria-live"), "polite");
  const light = await layout(page);
  assert.equal(light.scale, 1);
  assert.equal(light.wrap, "pre-wrap");
  assert.ok(light.cell_lines >= 2);
  assert.ok(Math.abs(light.column_width - 232) <= 2);
  await page.screenshot({ path: resolve(output, "gallery-light-browser.png"), fullPage: true });
  result.checks.push({ name: "browser light, comfortable, bounded wrapping", ...light });

  const file = page.getByRole("menuitem", { name: "File", exact: true });
  const view = page.getByRole("menuitem", { name: "Show", exact: true });
  await file.focus();
  await page.keyboard.press("ArrowDown");
  const open = page.getByRole("menuitem", { name: "Open workspace" });
  await focused(open);
  await page.keyboard.press("ArrowDown");
  const disabled = page.getByRole("menuitem", { name: "Unavailable command" });
  await focused(disabled);
  assert.equal(await disabled.isDisabled(), true);
  await page.keyboard.press("Enter");
  assert.equal(await statusText(page).innerText(), "Ready");
  await page.keyboard.press("Home");
  await focused(open);
  await page.keyboard.press("Enter");
  assert.equal(await statusText(page).innerText(), "File command invoked");
  await focused(file);
  await page.keyboard.press("ArrowRight");
  await focused(view);
  await page.keyboard.press("ArrowDown");
  await focused(page.getByRole("menuitem", { name: "Reset status" }));
  await page.keyboard.press("Escape");
  await focused(view);
  assert.equal(await view.getAttribute("aria-expanded"), "false");
  await page.keyboard.press("ArrowLeft");
  await focused(file);
  const focus = await file.evaluate(el => ({
    focused: el.matches(":focus-visible"),
    outline: getComputedStyle(el).outlineWidth,
  }));
  assert.equal(focus.focused, true);
  assert.equal(focus.outline, "2px");
  await view.click();
  await page.getByRole("menuitem", { name: "Reset status" }).click();
  await page.getByLabel("Language").focus();
  await page.keyboard.press("Alt+Shift+O");
  assert.equal(await statusText(page).innerText(), "Ready");
  await file.focus();
  await page.keyboard.press("Alt+Shift+O");
  assert.equal(await statusText(page).innerText(), "File command invoked");
  await file.click();
  await page.getByRole("heading", { name: "Shared workbench" }).click();
  assert.equal(await file.getAttribute("aria-expanded"), "false");

  const notes = page.getByRole("button", { name: "Notes panel", exact: true });
  await notes.focus();
  await page.keyboard.press("Space");
  assert.equal(await notes.getAttribute("aria-pressed"), "true");
  await page.getByRole("complementary", { name: "Optional notes" }).waitFor();
  const notesToggle = page.getByRole("button", { name: "Optional notes", exact: true });
  await notesToggle.click();
  assert.equal(await notesToggle.getAttribute("aria-expanded"), "false");
  assert.equal(await page.getByText("Notes remain available", { exact: false }).isVisible(), false);
  await notesToggle.click();
  assert.equal(await notesToggle.getAttribute("aria-expanded"), "true");

  const paneToggle = page.getByRole("button", { name: "Toggle inspection sets" });
  const paneResize = page.getByRole("separator", { name: "Resize inspection sets" });
  await paneToggle.click();
  assert.equal(await paneToggle.getAttribute("aria-expanded"), "false");
  assert.equal(await paneResize.count(), 0);
  await paneToggle.click();
  await paneResize.focus();
  await page.keyboard.press("ArrowRight");
  assert.equal(await paneResize.getAttribute("aria-valuenow"), "176");
  const pane = await paneResize.boundingBox();
  assert.ok(pane);
  await page.mouse.move(pane.x + pane.width / 2, pane.y + pane.height / 2);
  await page.mouse.down();
  await page.mouse.move(pane.x + pane.width / 2 + 24, pane.y + pane.height / 2, { steps: 5 });
  await page.mouse.up();
  assert.equal(await paneResize.getAttribute("aria-valuenow"), "200");

  const tableRegion = page.locator(".ait-ui-grid-region");
  await tableRegion.focus();
  await page.keyboard.press("Tab");
  const column = page.getByRole("separator", { name: "Resize observation column" });
  await focused(column);
  await page.keyboard.press("ArrowRight");
  assert.equal(await column.getAttribute("aria-valuenow"), "248");
  await page.keyboard.press("Home");
  assert.equal(await column.getAttribute("aria-valuenow"), "112");
  await page.keyboard.press("End");
  assert.equal(await column.getAttribute("aria-valuenow"), "360");
  await page.keyboard.press("Enter");
  assert.equal(await column.getAttribute("aria-valuenow"), "232");
  assert.equal(await page.getByRole("rowheader", { name: "Q-07" }).count(), 1);
  await page.keyboard.press("Tab");
  const cellAction = page.getByRole("button", { name: "Show Q-07" });
  await focused(cellAction);
  await page.keyboard.press("Enter");
  const summary = page.getByRole("tab", { name: "Summary" });
  const log = page.getByRole("tab", { name: "Log" });
  assert.equal(await page.getByRole("tabpanel", { name: "Summary" }).innerText(), "Q-07");
  await summary.focus();
  await page.keyboard.press("ArrowRight");
  await focused(log);
  assert.equal(await log.getAttribute("aria-selected"), "true");
  assert.equal(await page.getByRole("tabpanel", { name: "Log" }).innerText(), "Synthetic queue");
  const bottomToggle = page.getByRole("button", { name: "Toggle inspection panel" });
  await bottomToggle.click();
  assert.equal(await bottomToggle.getAttribute("aria-expanded"), "false");
  assert.equal(await page.getByRole("tabpanel", { name: "Log" }).count(), 0);
  await bottomToggle.click();
  assert.equal(await page.getByRole("tabpanel", { name: "Log" }).isVisible(), true);
  result.checks.push({ name: "menu focus and command guards, keyboard shortcuts, pointer pane resize, column focus, optional panel and tabs", ...focus });
  await wide.close();

  const narrow = await context({ viewport: { width: 520, height: 860 }, deviceScaleFactor: 2, colorScheme: "dark" });
  const localized = await narrow.newPage();
  localized.on("pageerror", error => result.console_errors.push(String(error)));
  await localized.goto(origin);
  await localized.getByLabel("Language").selectOption("zh");
  await localized.getByRole("heading", { name: "共享工作台" }).waitFor();
  assert.equal(await localized.locator("html").getAttribute("lang"), "zh-CN");
  await localized.getByLabel("主题").selectOption("system");
  await localized.getByLabel("密度").selectOption("compact");
  await localized.getByLabel("界面").selectOption("native");
  const dark = await layout(localized);
  assert.equal(dark.scale, 2);
  assert.notEqual(dark.background, light.background);
  assert.ok(dark.bar_height < light.bar_height);
  assert.ok(dark.grid_scroll > dark.grid_client);
  assert.equal(dark.page_width, dark.width);
  assert.ok(Math.abs(dark.column_width - 232) <= 2);
  assert.equal(dark.wrap, "pre-wrap");
  await localized.locator(".gallery-native-preview").click();
  assert.equal(await statusText(localized).innerText(), "已记录拖动意图");
  await localized.getByRole("button", { name: "请求关闭" }).click();
  assert.equal(await statusText(localized).innerText(), "已请求关闭");
  await localized.screenshot({ path: resolve(output, "gallery-dark-native-zh.png"), fullPage: true });
  result.checks.push({ name: "simulated native, zh-CN, system dark, compact, 2x DPR, constrained small viewport", ...dark });
  await localized.reload();
  await localized.getByRole("heading", { name: "Shared workbench" }).waitFor();
  assert.equal(await localized.getByLabel("Theme").inputValue(), "system");
  assert.equal(await localized.getByLabel("Density").inputValue(), "compact");
  await narrow.close();

  const responsive = await context({ viewport: { width: 901, height: 650 }, deviceScaleFactor: 1.5 });
  const workbench = await responsive.newPage();
  workbench.on("pageerror", error => result.console_errors.push(String(error)));
  await workbench.goto(origin);
  await workbench.getByRole("heading", { name: "R-74 / Review" }).waitFor();
  for (const width of [720, 900, 901, 1088, 1360]) {
    await workbench.setViewportSize({ width, height: width === 720 ? 540 : 720 });
    const current = await layout(workbench);
    assert.equal(current.width, width);
    assert.equal(current.scale, 1.5);
    assert.ok(current.heading_width > 0 && current.heading_center >= 0 && current.heading_center < width);
    assert.equal(current.page_width, width);
    await workbench.getByRole("button", { name: "Show inspection summary" }).click();
    assert.equal(await workbench.getByRole("tab", { name: "Summary" }).getAttribute("aria-selected"), "true");
    result.checks.push({ name: "workbench heading and command remain reachable", ...current });
    if (width === 901) await workbench.screenshot({ path: resolve(output, "gallery-workbench-901.png"), fullPage: true });
  }
  await responsive.close();
  assert.deepEqual(result.console_errors, []);
  assert.deepEqual(result.outside_requests, []);
} finally {
  try {
    if (browser) await browser.close();
  } finally {
    try {
      if (browserServer) await browserServer.close();
    } finally {
      server.closeAllConnections();
      await new Promise(resolveClose => server.close(resolveClose));
      result.process = processResult;
      if (processResult) assert.equal(processResult.closed, true);
      await writeFile(resolve(output, "gallery-smoke.json"), JSON.stringify(result, null, 2) + "\n");
    }
  }
}
