import { useEffect, useState } from 'react';
import type { BlogPost } from '@/components/BlogPage';
const slugFromTitle = (title:string) => title.normalize('NFKD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
const blank:BlogPost={slug:'',title:'',excerpt:'',body:'',image:'',imageAlt:'',seoTitle:'',metaDescription:'',published:false,publishedAt:'',updatedAt:''};
export default function BlogManager(){
 const [posts,setPosts]=useState<BlogPost[]>([]),[current,setCurrent]=useState<BlogPost|null>(null),[busy,setBusy]=useState(false),[message,setMessage]=useState(''),[slugEdited,setSlugEdited]=useState(false);
 async function load(){try{const r=await fetch('/api/admin/blog');if(!r.ok)throw Error('Could not load articles');const data=await r.json();setPosts(data.posts||[])}catch(e){setMessage(String(e))}}
 useEffect(()=>{void load()},[]);
 function edit<K extends keyof BlogPost>(key:K,value:BlogPost[K]){if(key==='slug')setSlugEdited(true);setCurrent(p=>p?{...p,[key]:value,...(key==='title'&&!slugEdited?{slug:slugFromTitle(String(value))}:{})}:p)}
 async function save(){if(!current)return;
 const errors=[];
 if(!current.title.trim())errors.push('Enter an article title.');
 if(current.title.length>160)errors.push('Keep the title within 160 characters.');
 if(!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(current.slug))errors.push('Use a URL slug with lowercase letters, numbers and hyphens.');
 if(!current.body.trim())errors.push('Enter the article body.');
 if(current.body.length>100000)errors.push('Keep the article body within 100,000 characters.');
 if(current.excerpt.length>500)errors.push('Keep the summary within 500 characters.');
 if(current.image&&!(/^https:\/\//.test(current.image)||/^\/media\/[a-f0-9-]{36}$/.test(current.image)))errors.push('Use a complete HTTPS image URL or an uploaded /media/ image address.');
 if(current.seoTitle.length>180)errors.push('Keep the SEO title within 180 characters.');
 if(current.metaDescription.length>300)errors.push('Keep the meta description within 300 characters.');
 if(errors.length){setMessage(errors.join(' '));return;}
 setBusy(true);setMessage('');try{const r=await fetch('/api/admin/blog',{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify(current)});const d=await r.json();if(!r.ok)throw Error(d.error||'Could not save');setPosts(items=>[d.post||current,...items.filter(p=>p.slug!==current.slug)]);setCurrent(null);setMessage(current.published?'Article published. It may take up to a minute to appear everywhere.':'Draft saved. It is not visible to visitors yet.')}catch(e){setMessage((e as Error).message)}finally{setBusy(false)}}
 async function remove(slug:string){if(!confirm('Delete this article permanently?'))return;setBusy(true);try{const r=await fetch('/api/admin/blog/'+encodeURIComponent(slug),{method:'DELETE'});if(!r.ok)throw Error('Delete failed');setCurrent(null);setPosts(items=>items.filter(p=>p.slug!==slug));setMessage('Article deleted')}catch(e){setMessage((e as Error).message)}finally{setBusy(false)}}
 return <section className="admin-blog"><h2>Blog articles</h2><p>Enter a title and article body. The URL slug is generated automatically. Leave Published unticked to save a draft, or tick it to publish. Use the Save draft / Publish article button below. Separate paragraphs with blank lines and start headings with ##.</p><button type="button" onClick={()=>{setCurrent({...blank});setSlugEdited(false);setMessage('')}}>+ New article</button>{message&&<p role="status">{message}</p>}{current?<div className="admin-entry"><h3>{current.title||'New article'}</h3>{([
 ['title','Article title'],['slug','URL slug (e.g. computer-recycling-sydney)'],['excerpt','Short summary'],['image','Featured image URL (HTTPS or /media/…)'],['imageAlt','Image description'],['seoTitle','SEO title'],['metaDescription','Meta description']
 ] as const).map(([key,label])=><label className="admin-field" key={key}><span>{label}</span><input maxLength={key==='title'?160:key==='excerpt'?500:key==='seoTitle'?180:key==='metaDescription'?300:undefined} value={current[key]} onChange={e=>edit(key,e.target.value)}/></label>)}<label className="admin-field"><span>Article body (separate paragraphs with blank lines)</span><textarea maxLength={100000} rows={16} value={current.body} onChange={e=>edit('body',e.target.value)}/></label><label className="admin-field"><span><input type="checkbox" checked={current.published} onChange={e=>edit('published',e.target.checked)}/> Published (visible to visitors and search engines)</span></label><button type="button" disabled={busy} onClick={()=>void save()}>{busy?'Saving…':current.published?'Publish article':'Save draft'}</button> <button type="button" onClick={()=>setCurrent(null)}>Cancel</button>{current.slug&&<button type="button" disabled={busy} onClick={()=>void remove(current.slug)}>Delete article</button>}</div>:<div>{posts.map(p=><article className="admin-entry" key={p.slug}><h3>{p.title}</h3><p>{p.published?'Published':'Draft'} · /blog/{p.slug}</p><button type="button" onClick={()=>{setCurrent({...p});setSlugEdited(true);setMessage('')}}>Edit</button> {p.published&&<a href={'/blog/'+p.slug} target="_blank" rel="noreferrer">View article ↗</a>}</article>)}{!posts.length&&<p>No articles yet.</p>}</div>}</section>
}
