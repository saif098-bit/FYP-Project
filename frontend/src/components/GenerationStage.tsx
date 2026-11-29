import { useEffect, useState } from 'react'
import { request } from '../api/client'

interface Status { job: {status:string; current_stage:string|null} | null }
export function GenerationStage({storyId}:{storyId:string}) {
  const [stage,setStage]=useState('')
  useEffect(()=>{
    let active=true
    async function read(){
      try {
        const {job}=await request<Status>('/stories/'+encodeURIComponent(storyId)+'/generation')
        if(active && job) setStage(job.current_stage || job.status)
      } catch { /* The story status and manual refresh remain available. */ }
    }
    void read()
    const timer=window.setInterval(read,6000)
    return ()=>{active=false;window.clearInterval(timer)}
  },[storyId])
  return <p className="stage-readout" role="status">Latest generation stage <strong>{stage || 'Waiting for an update'}</strong></p>
}
