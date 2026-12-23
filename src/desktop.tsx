import {useState} from "react";
export const desktopThemes = ["system","light","dark","nasa","oled"] as const;
export type DesktopTheme = typeof desktopThemes[number];
export function appearanceFor(theme:DesktopTheme,darkSystem:boolean){
 const active=theme==="system"?(darkSystem?"dark":"light"):theme;
 return {skin:active,base:active==="oled"||active==="dark"?"dark":"light"} as const;
}
export function WindowControls({invoke,maximized}:{invoke:(cmd:"min"|"max"|"close")=>void,maximized:boolean}){
 return <>{(["min","max","close"] as const).map((k,i)=>{
 const label=["最小化",maximized?"还原窗口":"最大化窗口","关闭"][i];
 return <button key={k} type="button" data-win={k} title={label} aria-label={label} onClick={()=>invoke(k)}>
 <svg width="16" height="16" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true"><path d={["M3 10h14",maximized?"M3 7h10v10H3z M7 5V3h10v10h-2":"M4 4h12v12H4z","M4 4l12 12M16 4L4 16"][i]}/></svg></button>
 })}</>
}
export function AboutPanel(props:{name:string,version:string,edition:string,facts:ReadonlyArray<[string,string]>,copy:(text:string)=>Promise<void>,close:()=>void}){
 const [msg,message]=useState("");
 const report=[props.name+" "+props.version,props.edition,...props.facts.map(r=>r.join("  "))].join("\n");
 return <section className="ait-info"><small>{props.edition}</small><h2>{props.name}　v{props.version}</h2>
 <dl>{props.facts.map(([k,v])=><div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
 <div role="status">{msg}</div><footer><button onClick={async()=>{try{await props.copy(report);message("已复制版本摘要")}catch{message("复制失败，请手动选择文本")}}}>复制诊断摘要</button><button className="main" onClick={props.close}>关闭</button></footer></section>
}
export function ThemePicker({value,onChange,labels}:{value:DesktopTheme,onChange:(k:DesktopTheme)=>void,labels:Record<DesktopTheme,string>}){
 return <select aria-label="外观主题" value={value} onChange={e=>onChange(e.target.value as DesktopTheme)}>{desktopThemes.map(t=><option key={t} value={t}>{labels[t]}</option>)}</select>
}
export type RecordAction={id:string,label:string,disabled?:boolean};
export function RecordList({items,action}:{items:ReadonlyArray<{id:string,title:string,detail:string,actions:RecordAction[]}>,action:(id:string,cmd:string)=>void}){
 return <div className="ait-records">{items.map(r=><article key={r.id}><div><strong>{r.title}</strong><small>{r.detail}</small></div>
 <div>{r.actions.map(a=><button type="button" key={a.id} disabled={a.disabled} data-operation={a.id} onClick={()=>action(r.id,a.id)}>{a.label}</button>)}</div></article>)}</div>
}


/** Shared shell works with React editors and stable DOM islands alike. */
export function DesktopShell(p:{title:React.ReactNode,commands:React.ReactNode,children:React.ReactNode,left?:React.ReactNode,right?:React.ReactNode,status?:React.ReactNode,compact?:boolean}){
 return <div className="ait-desktop"><header className="ait-title">{p.title}</header>
 <section className="ait-command">{p.commands}</section>
 <div className="ait-center">{p.left&&<aside className="ait-dock">{p.left}</aside>}<main>{p.children}</main>
 {p.right&&<aside className="ait-dock">{p.right}</aside>}</div>{p.status&&<footer className="ait-status">{p.status}</footer>}</div>
}
export function attachDesktop(parts:{root:HTMLElement,title:HTMLElement,commands?:HTMLElement|null,center?:HTMLElement|null,panels?:HTMLElement[],status?:HTMLElement|null}){
 parts.root.classList.add('ait-desktop');parts.title.classList.add('ait-title');
 parts.commands?.classList.add('ait-command');parts.center?.classList.add('ait-center');parts.status?.classList.add('ait-status');
 for(const p of parts.panels||[])p.classList.add('ait-dock')
}
export function showDock(panel:HTMLElement,toggle:HTMLElement,show:boolean){
 panel.classList.toggle("fold",!show);panel.inert=!show;toggle.setAttribute("aria-expanded",String(show))
 if(!show&&panel.contains(document.activeElement))toggle.focus()
}
type MenuRow=readonly [string,string,string?]|null;
export function populateMenu(menu:HTMLElement,trigger:HTMLElement,items:readonly MenuRow[],action:(id:string)=>void,disabled:(id:string)=>boolean,focus=true){
 menu.dataset.owner=trigger.id;menu.hidden=false;menu.setAttribute("aria-labelledby",trigger.id);trigger.setAttribute("aria-expanded","true");
 menu.replaceChildren();
 for(const item of items){
  if(!item){const sep=document.createElement("hr");sep.setAttribute("role","separator");menu.append(sep);continue}
  const [title,id,shortcut]=item,b=document.createElement("button"),k=document.createElement("small");
  b.type="button";b.dataset.go=id;b.setAttribute("role","menuitem");b.disabled=disabled(id);b.textContent=title;k.textContent=shortcut||"";b.append(k);
  b.onclick=()=>{trigger.focus();action(id)};menu.append(b)
 }
 const rect=trigger.getBoundingClientRect()
 menu.style.left=Math.max(0,Math.min(window.innerWidth-menu.offsetWidth,rect.left))+"px"
 menu.style.top=(trigger.closest('header')?.getBoundingClientRect().bottom??rect.bottom)+"px"
 if(focus)menu.querySelector<HTMLButtonElement>('button:not(:disabled)')?.focus()
}

/** Independent tool windows use the same caption and window commands as the main editor. */
export function ToolTitleBar(p:{caption:string,icon?:string,invoke:(cmd:"min"|"max"|"close")=>void,maximized:boolean}){
 return <><div className="ait-caption">{p.icon&&<img src={p.icon} alt="" width={18} height={18}/>}<span>{p.caption}</span></div>
 <div className="ait-window-buttons"><WindowControls invoke={p.invoke} maximized={p.maximized}/></div></>
}

/** Default to the system palette when the setting is absent or no longer supported. */
export function applyDesktopTheme(root:Pick<HTMLElement,"dataset">,preference:unknown,darkSystem:boolean){
 const selected=desktopThemes.find(theme=>theme===preference)??"system"
 const result=appearanceFor(selected,darkSystem)
 root.dataset.theme=result.base
 root.dataset.skin=result.skin
 return result
}
