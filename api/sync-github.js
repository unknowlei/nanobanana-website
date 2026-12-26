// Vercel: apply a bounded delta to the exact catalog revision.
import { requireAdmin } from '../lib/admin-auth.js';
import { applyDelta, catalogHash, byteLength, SYNC_LIMIT, SYNC_PROTOCOL, validHash } from '../lib/catalog-sync.js';

export default async function handler(req,res) {
  if(req.method!=='POST') return res.status(405).json({success:false,error:'Method not allowed'});
  try {
    const token=await requireAdmin(req,res); if(!token) return;
    const delta=req.body;
    if(delta?.protocol!==SYNC_PROTOCOL || !validHash(delta.baseHash) || !validHash(delta.targetHash) || !Array.isArray(delta.edits))
      return res.status(409).json({success:false,error:'请先导出未同步草稿，再刷新至新版同步页面。旧版全量同步已停用。'});
    if(byteLength(JSON.stringify(delta))>SYNC_LIMIT) return res.status(413).json({success:false,error:'本次改动过大，草稿未丢失，请导出后分批同步。'});
    const GITHUB_TOKEN=process.env.GITHUB_TOKEN;
    const repo=process.env.GITHUB_REPO || 'unknowlei/nanobanana-website';
    const path=process.env.GITHUB_FILE_PATH || 'public/data.json';
    if(!GITHUB_TOKEN) return res.status(500).json({success:false,error:'GitHub token not configured'});
    const headers={Authorization:'token '+GITHUB_TOKEN,Accept:'application/vnd.github.object+json'};
    const url='https://api.github.com/repos/'+repo+'/contents/'+path;
    const info=await fetch(url,{headers});
    if(!info.ok) return res.status(502).json({success:false,error:'读取 GitHub 数据版本失败（HTTP '+info.status+'）'});
    const file=await info.json();
    if(!file.sha) return res.status(502).json({success:false,error:'GitHub 未返回文件版本'});
    // Contents responses >1 MB may omit content. Read the exact immutable blob SHA.
    let text;
    if(file.encoding==='base64' && file.content) text=Buffer.from(file.content,'base64').toString('utf8');
    else {
      const blob=await fetch('https://api.github.com/repos/'+repo+'/git/blobs/'+file.sha,{headers:{...headers,Accept:'application/vnd.github+json'}});
      if(!blob.ok) return res.status(502).json({success:false,error:'读取 GitHub 数据文件失败（HTTP '+blob.status+'）'});
      const value=await blob.json();
      if(value.encoding!=='base64' || typeof value.content!=='string') return res.status(502).json({success:false,error:'GitHub 数据文件格式异常'});
      text=Buffer.from(value.content,'base64').toString('utf8');
    }
    const current=JSON.parse(text), currentHash=await catalogHash(current);
    if(currentHash===delta.targetHash) return res.status(200).json({success:true,hash:currentHash,alreadySynced:true});
    if(currentHash!==delta.baseHash) return res.status(409).json({success:false,error:'云端数据已变化。请先导出当前草稿，核对后再同步，避免覆盖其他修改。'});
    let next;
    try {next=applyDelta(current,delta);if(await catalogHash(next)!==delta.targetHash) throw new Error('Target hash mismatch');}
    catch {return res.status(400).json({success:false,error:'增量数据校验失败，未写入 GitHub。'});}
    const content=Buffer.from(JSON.stringify({...current,...next,lastUpdated:new Date().toISOString()},null,2)).toString('base64');
    const update=await fetch(url,{method:'PUT',headers:{...headers,Accept:'application/vnd.github+json','Content-Type':'application/json'},body:JSON.stringify({message:'同步提示词增量更新',content,sha:file.sha})});
    if(!update.ok) return res.status(update.status===409||update.status===422?409:502).json({success:false,error:'GitHub 写入失败（HTTP '+update.status+'），本地草稿保留，请重试前核对云端。'});
    const result=await update.json();
    return res.status(200).json({success:true,hash:delta.targetHash,commit:result.commit});
  } catch(error) {
    console.error('Sync error:',error?.name);
    return res.status(500).json({success:false,error:'同步服务异常，本地草稿保留。'});
  }
}
