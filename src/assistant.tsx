import {useEffect,useRef,useState} from "react";

export interface AssistantLabels {
  title:string; description:string; connection:string; endpoint:string; model:string; credential:string;
  optIn:string; prompt:string; send:string; cancel:string; clear:string; busy:string;
  user:string; assistant:string; error:string; local:string; remote:string;
}
export interface AssistantPanelProps {
  labels:AssistantLabels;
  messages:readonly {role:"user"|"assistant";text:string}[];
  busy:boolean; error?:string; allowRemote?:boolean; allowContext?:boolean; prefix?:string;
  onSend:(question:string,connection:{endpoint:string;model:string;credential:string;include:boolean})=>void;
  onCancel:()=>void; onClear:()=>void;
}
/** The host owns lifecycle, authorization, transport and message content. */
export function AssistantPanel(p:AssistantPanelProps){
  const l=p.labels, id=p.prefix??"ait";
  const [draft,write]=useState(""), [endpoint,setEndpoint]=useState(""), [model,setModel]=useState("");
  const [include,setInclude]=useState(false), secret=useRef<HTMLInputElement>(null), log=useRef<HTMLDivElement>(null);
  const remote=!!p.allowRemote&&!!endpoint.trim();
  useEffect(()=>{if(log.current)log.current.scrollTop=log.current.scrollHeight},[p.messages,p.busy]);
  function send(){
    if(!draft.trim()||p.busy)return;
    p.onSend(draft.trim(),{endpoint:remote?endpoint:"",model:remote?model:"",credential:remote?secret.current?.value??"":"",include:remote&&!!p.allowContext&&include});
    if(!remote||model.trim())write("");
  }
  return <section className="ait-assistant" aria-label={l.title}>
    <div className="ait-assistant-head"><strong>{l.title}</strong><small>{remote?l.remote:l.local}</small></div>
    <div className="ait-assistant-options"><p>{l.description}</p>
    {p.allowRemote&&<details><summary>{l.connection}</summary>
      <label>{l.endpoint}<input type="url" id={id+"-endpoint"} autoComplete="off" value={endpoint} onChange={e=>{
        setEndpoint(e.target.value);setInclude(false);if(secret.current)secret.current.value="";
      }}/></label>
      <label>{l.model}<input id={id+"-model"} value={model} onChange={e=>setModel(e.target.value)}/></label>
      <label>{l.credential}<input type="password" ref={secret} autoComplete="off" id={id+"-key"}/></label>
      {p.allowContext&&<label><input type="checkbox" checked={include} disabled={!remote} id={id+"-context"} onChange={e=>setInclude(e.target.checked)}/> {l.optIn}</label>}
    </details>}</div>
    <div className="ait-assistant-log" ref={log} role="log" aria-live="polite" id={id+"-chat-history"}>
      {p.messages.map((m,i)=><div className={"ait-message "+m.role} key={i}><small>{l[m.role]}</small><p data-user-content="true" dir="auto">{m.text}</p></div>)}
      {p.busy&&<p role="status">{l.busy}</p>}{p.error&&<p role="alert">{p.error||l.error}</p>}
    </div>
    <textarea value={draft} maxLength={8000} placeholder={l.prompt} aria-label={l.prompt} id={id+"-question"} rows={3}
      onChange={e=>write(e.target.value)} onKeyDown={e=>{if(e.key==="Enter"&&!e.shiftKey&&!e.nativeEvent.isComposing){e.preventDefault();send()}}}/>
    <div className="ait-assistant-actions"><button type="button" onClick={p.onClear}>{l.clear}</button>
      {p.busy?<button type="button" onClick={p.onCancel}>{l.cancel}</button>:<button type="button" className="main" id={id+"-ask"} disabled={!draft.trim()} onClick={send}>{l.send}</button>}</div>
  </section>
}

export interface DockTabsProps {
  items:readonly {id:string;title:string}[];active:string;addLabel:string;closeLabel:string;
  onSelect:(id:string)=>void;onClose:(id:string)=>void;onAdd:()=>void;addId?:string;
}
export function DockTabs(p:DockTabsProps){
  const rail=useRef<HTMLDivElement>(null);
  useEffect(()=>{rail.current?.querySelector('[aria-selected=true]')?.scrollIntoView({block:"nearest",inline:"nearest"})},[p.active]);
  return <div className="ait-tabs"><div role="tablist" ref={rail}>{p.items.map((t,i)=>
    <div key={t.id} className="ait-tab" role="presentation">
      <button type="button" role="tab" data-tab-id={t.id} aria-selected={t.id===p.active} tabIndex={t.id===p.active?0:-1} title={t.title}
        onClick={()=>p.onSelect(t.id)} onKeyDown={e=>{
          if(e.key==="Delete")p.onClose(t.id);
          if(e.key==="ArrowLeft"||e.key==="ArrowRight"){
            const index=(i+(e.key==="ArrowLeft"?-1:1)+p.items.length)%p.items.length;
            p.onSelect(p.items[index].id);(rail.current?.querySelectorAll("button[role=tab]")[index] as HTMLElement)?.focus();
          }
        }}>{t.title}</button>
      <button type="button" aria-label={p.closeLabel+" "+t.title} data-tab-close={t.id} onClick={()=>p.onClose(t.id)}>×</button>
    </div>)}</div>
    <button type="button" title={p.addLabel} aria-label={p.addLabel} id={p.addId} onClick={p.onAdd}>＋</button>
  </div>
}
