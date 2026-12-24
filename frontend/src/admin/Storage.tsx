import { useEffect, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { request } from '../api/client'
import { useAdminData, type StoryRecord } from './data'
import './storage.css'

type Usage = {used:number|null,local:number,limit:number,free:number}
type Row = StoryRecord & {cloud:number,local:number,pending:boolean,transfer:string|null}
const size=(n:number)=> n>=1e9 ? (n/1e9).toFixed(2)+' GB' : (n/1e6).toFixed(1)+' MB'
export function CapacityAlert() {
 const [data,setData]=useState<Usage>()
 useEffect(()=>{
   let live=true
   const get=()=>request<Usage>('/admin/storage/usage').then(v=>{if(live)setData(v)}).catch(()=>{})
   void get()
   const timer=setInterval(get,120000)
   return ()=>{live=false;clearInterval(timer)}
 },[])
 if(!data || (data.used!==null && data.used<7e9))return null
 return <div className="vault-note" role="status">{data.used===null?'Cloud unavailable. Check your storage connection.':size(data.used)+' in cloud storage. '+(data.used>=data.limit?'New stories will stay local.':'Archive older stories to free space.')} <Link to="/admin/storage">Manage storage</Link></div>
}
export function Storage() {
 const usage=useAdminData<Usage>('/storage/usage')
 const list=useAdminData<Row[]>('/storage')
 const [params]=useSearchParams()
 const [q,setQ]=useState('')
 const [filter,setFilter]=useState('All')
 const [sort,setSort]=useState('Oldest')
 const [target,setTarget]=useState<{row:Row,archive:boolean}>()
 const [notice,setNotice]=useState('')
 const [busy,setBusy]=useState(false)
 const [typed,setTyped]=useState('')
 const modal=useRef<HTMLDialogElement>(null)
 function reload(){usage.refresh();list.refresh()}
 useEffect(()=>{
   if(list.data?.some(r=>r.transfer==='pending')){
     const timer=setTimeout(reload,15000)
     return ()=>clearTimeout(timer)
   }
 },[list.data])
 const m=usage.data
 const rows=(list.data??[]).filter(r=>(!params.get('user_id')||r.user_id===params.get('user_id')) &&
  [r.title,r.owner,r.owner_email].join(' ').toLowerCase().includes(q.toLowerCase()) &&
  (filter==='All'||(filter==='Cloud'?r.cloud>0||r.pending:r.local>0)))
 if(sort==='Largest')rows.sort((a,b)=>b.local+b.cloud-a.local-a.cloud)
 if(sort==='Newest')rows.reverse()
 function open(row:Row,archive:boolean){ setTyped('');setTarget({row,archive});modal.current?.showModal() }
 async function submit(){
  if(!target||busy||(!target.archive && typed!=='DELETE'))return
  setBusy(true)
  const {row,archive}=target
  try{
   const result=await request<{message:string}>('/admin/storage/'+row.id+(archive?'/archive':''),{method:archive?'POST':'DELETE',body:{confirm:(archive?'':'DELETE ')+row.id}})
   setNotice(result.message)
  }catch(e){setNotice(e instanceof Error?e.message:'Refresh and check the transfer.')}
  finally{setBusy(false);modal.current?.close();reload()}
 }
 return <section className="vault">
  <header><div><small>MEDIA LIBRARY</small><h1>Storage</h1></div><button className="btn btn-secondary" onClick={reload}>Refresh</button></header>
  {m&&<div className="vault-grid"><article><small>Cloudflare R2</small><strong>{m.used===null?'Unavailable':size(m.used)}</strong>
  <progress max={m.limit} value={m.used??0} aria-label="Cloud capacity" /> <span>7 GB warning · 9 GB local fallback</span></article>
  <article><small>Local story media</small><strong>{size(m.local)}</strong><span>{size(m.free)} free on the media drive</span></article>
  <article><small>Stories with media</small><strong>{list.data?.length??'…'}</strong><span>Includes archived and original local stories</span></article></div>}
  <p>Archiving frees cloud space and keeps the story available to its owner while this server is running.</p>
  <div className="vault-tools"><input type="search" placeholder="Find a story, name or email" aria-label="Find a story" value={q} onChange={e=>setQ(e.target.value)}/>
   <select aria-label="Storage location" value={filter} onChange={e=>setFilter(e.target.value)}>{['All','Cloud','Local'].map(x=><option key={x}>{x}</option>)}</select>
   <select aria-label="Sort stories" value={sort} onChange={e=>setSort(e.target.value)}>{['Oldest','Newest','Largest'].map(x=><option key={x}>{x}</option>)}</select>
   {params.get('user_id')&&<Link to="/admin/storage">All accounts</Link>}
  </div>
  {(notice||list.error||usage.error)&&<div role="status" className="vault-note">{notice||list.error?.message||usage.error?.message}</div>}
  {list.loading?'Loading stories…':rows.length===0?'No matching stories.':rows.map(r=><article className="vault-row" key={r.id}>
    <div><Link to={'/admin/stories/'+r.id}>{r.title}</Link><span>{r.owner} · {r.owner_email}</span><span>{new Date(r.created_at).toLocaleDateString()}</span></div>
    <div><b>{r.pending?'Cleanup pending':r.transfer==='pending'?'Uploading':r.transfer==='fallback'?'Local fallback':r.transfer==='archived'?'Archived':r.cloud?(r.local?'Cloud + local':'Cloud'):'Local'}</b><span>{size(r.cloud+r.local)}</span></div>
    <div className="vault-tools">{(r.cloud>0||r.pending)&&<button className="btn btn-secondary btn-sm" onClick={()=>open(r,true)}>{r.pending?'Retry cleanup':'Archive locally'}</button>}
    <button className="vault-delete" disabled={r.transfer==='pending'||['queued','generating'].includes(r.status)} onClick={()=>open(r,false)}>Delete</button></div>
   </article>)}
   <dialog ref={modal} onCancel={e=>{if(busy)e.preventDefault()}}>
    <h2>{target?.archive?'Move to local storage?':'Permanently delete this story?'}</h2>
    <p><b>{target?.row.title}</b> · {target?.row.owner_email}</p>
    {target?.archive?<p>The server verifies the local files before deleting the cloud copies.</p>:<label>This removes the story, quiz progress and both cloud and local media. Type DELETE to confirm.<input autoComplete="off" value={typed} onChange={e=>setTyped(e.target.value)}/></label>}
    <div className="vault-tools"><button className="btn btn-secondary" disabled={busy} onClick={()=>modal.current?.close()}>Cancel</button>
    <button className={'btn '+(target?.archive?'btn-primary':'btn-danger')} disabled={busy||(!target?.archive&&typed!=='DELETE')} onClick={()=>void submit()}>{busy?'Working…':target?.archive?'Archive locally':'Delete permanently'}</button></div>
   </dialog>
 </section>
}
