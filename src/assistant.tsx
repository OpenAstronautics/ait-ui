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
  providers?:readonly {id:string;label:string;endpoint:string;model:string;requiresKey?:boolean;hint?:string;placeholder?:string}[];
  suggestions?:readonly string[];
  contextPreview?:string;
  onSend:(question:string,connection:{provider?:string;endpoint:string;model:string;credential:string;include:boolean})=>void;
  onCancel:()=>void; onClear:()=>void;
}
/** The host owns lifecycle, authorization, transport and message content. */
export function AssistantPanel(p:AssistantPanelProps){
  const l=p.labels, id=p.prefix??"ait";
  const [draft,write]=useState(""), [endpoint,setEndpoint]=useState(""), [model,setModel]=useState("");
  const [mode,setMode]=useState(""),[include,setInclude]=useState(false);
  const secret=useRef<HTMLInputElement>(null), log=useRef<HTMLDivElement>(null);
  const provider=p.providers?.find(item=>item.id===mode);
  const remote=!!p.allowRemote&&(p.providers?!!provider:!!endpoint.trim());
  useEffect(()=>{if(log.current)log.current.scrollTop=log.current.scrollHeight},[p.messages,p.busy]);
  function resetDisclosure(){
    setInclude(false);
    if(secret.current)secret.current.value="";
  }
  function choose(value:string){
    const next=p.providers?.find(item=>item.id===value);
    resetDisclosure();setMode(value);setModel(next?.model??"");setEndpoint(next?.endpoint??"");
  }
  function send(){
    if(!draft.trim()||p.busy)return;
    const credential=remote?secret.current?.value.trim()??"":"";
    p.onSend(draft.trim(),{...(remote&&provider?{provider:provider.id}:{}),endpoint:remote?endpoint:"",model:remote?model:"",credential,include:remote&&!!p.allowContext&&include});
    if(!remote||(endpoint.trim()&&model.trim()&&(!provider?.requiresKey||credential)))write("");
  }
  const fields=<>
    <label>{l.endpoint}<input type="url" id={id+"-endpoint"} autoComplete="off" value={endpoint} readOnly={!!provider?.endpoint}
      disabled={p.busy} placeholder={provider?.placeholder} onChange={e=>{setEndpoint(e.target.value);resetDisclosure()}}/></label>
    <label>{l.model}<input id={id+"-model"} disabled={p.busy} value={model} onChange={e=>setModel(e.target.value)}/></label>
    <label>{l.credential}{provider?.requiresKey?" *":""}<input type="password" ref={secret} autoComplete="off" disabled={p.busy} id={id+"-key"}/></label>
    {provider?.hint&&<p>{provider.hint}</p>}
  </>;
  return <section className="ait-assistant" aria-label={l.title}>
    <div className="ait-assistant-head"><strong>{l.title}</strong><small>{remote?provider?.label??l.remote:l.local}</small></div>
    <div className="ait-assistant-options">
      {p.allowRemote&&p.providers&&<select id={id+"-provider"} value={mode} aria-label={l.connection} disabled={p.busy} onChange={e=>choose(e.target.value)}>
        <option value="">{l.local}</option>
        {p.providers.map(item=><option key={item.id} value={item.id}>{item.label}</option>)}
      </select>}
      <p>{l.description}</p>
      {p.allowRemote&&(!p.providers||remote)&&<details key={mode} open={!!provider}>
        <summary>{l.connection}</summary>{fields}
      </details>}
      {remote&&p.allowContext&&<label className="ait-assistant-share"><input type="checkbox" checked={include} disabled={p.busy} id={id+"-context"} onChange={e=>setInclude(e.target.checked)}/> {l.optIn}</label>}
      {remote&&p.allowContext&&include&&p.contextPreview&&<div className="ait-assistant-preview" data-user-content="true">{p.contextPreview}</div>}
    </div>
    <div className="ait-assistant-log" ref={log} role="log" aria-live="polite" id={id+"-chat-history"}>
      {!p.messages.length&&p.suggestions?.map(text=><button type="button" className="ait-assistant-suggestion" key={text} onClick={()=>write(text)}>{text}</button>)}
      {p.messages.map((m,i)=><div className={"ait-message "+m.role} key={i}><small>{l[m.role]}</small><p data-user-content="true" dir="auto">{m.text}</p></div>)}
      {p.busy&&<p role="status">{l.busy}</p>}{p.error&&<p role="alert">{p.error||l.error}</p>}
    </div>
    <textarea value={draft} maxLength={8000} placeholder={l.prompt} aria-label={l.prompt} id={id+"-question"} rows={3}
      onChange={e=>write(e.target.value)} onKeyDown={e=>{if(e.key==="Enter"&&!e.shiftKey&&!e.nativeEvent.isComposing){e.preventDefault();send()}}}/>
    <div className="ait-assistant-actions"><button type="button" onClick={()=>{resetDisclosure();write("");p.onClear()}}>{l.clear}</button>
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
