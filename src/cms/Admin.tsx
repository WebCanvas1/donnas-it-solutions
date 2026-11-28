
// Compress photographs before sending them to KV; retain GIF animation and small files.
async function prepareImageUpload(file: File): Promise<File> {
  if (file.type === 'image/gif' || !file.type.startsWith('image/')) return file;
  const bitmap = await createImageBitmap(file);
  try {
    const maxEdge = 1400;
    const scale = Math.min(1, maxEdge / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(bitmap.width * scale));
    canvas.height = Math.max(1, Math.round(bitmap.height * scale));
    const ctx = canvas.getContext('2d');
    if (!ctx) return file;
    ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise<Blob | null>(resolve => canvas.toBlob(resolve, 'image/webp', 0.78));
    if (!blob || blob.size >= file.size) return file;
    return new File([blob], file.name.replace(/\.[^.]+$/, '') + '.webp', { type: 'image/webp' });
  } finally { bitmap.close(); }
}
import { useEffect, useState } from 'react';
import { defaultServices } from '@/data/services';
import { defaultTexts, defaultCollectionPhotos, type SiteContent } from './content';
import './admin.css';
import BlogManager from './BlogManager';
const collection = ['Laptops','Desktops & Monitors','Mobile Phones','Cables & Wires','Hard Drives','Tablets','Cameras','Headsets & Audio','Batteries & UPS','Circuit Boards'];
const initial: SiteContent = { legalPages: { privacyPolicy: '', termsConditions: '' }, videos: [{url:'https://youtu.be/1DvInYwMpjw',title:'Donna’s IT Solutions video 1'},{url:'https://youtu.be/PXlHqLo8Xxk',title:'Donna’s IT Solutions video 2'}], reviews: [], googleReviewsUrl: 'https://share.google/RB5ApmKPJn3uebPDQ', extraSections: [], texts: defaultTexts, settings: { phone: '0470 624 714', email: 'info@donnasitsolutions.com.au', whatsapp: '61470624714' }, services: defaultServices, collectionItems: collection.filter(name => !/^circuit boards?\.?$/i.test(name.trim())).map(name => ({ name, image: defaultCollectionPhotos[name] || '' })), processSteps: [['01','Tell us what you have','Submit the collection form with details about your equipment, location and approximate quantity.'],['02','We discuss the pickup','We’ll confirm the equipment, quantity, collection address and suitable collection arrangements.'],['03','We collect','Our team arrives and removes the equipment.']] };
function notifyToast(kind: 'success' | 'error', title: string, detail: string) {
  window.dispatchEvent(new CustomEvent('admin-toast', { detail: { kind, title, detail, id: Date.now() } }));
}
function Toast() {
  const [toast, setToast] = useState<{ kind: 'success' | 'error'; title: string; detail: string; id: number } | null>(null);
  useEffect(() => {
    const handler = (event: Event) => setToast((event as CustomEvent).detail);
    window.addEventListener('admin-toast', handler);
    return () => window.removeEventListener('admin-toast', handler);
  }, []);

  return <div className="admin-toast-region" aria-live="polite" aria-atomic="true">{toast && <div className={'admin-toast admin-toast-' + toast.kind} role={toast.kind === 'error' ? 'alert' : 'status'}><span className="admin-toast-icon" aria-hidden="true">{toast.kind === 'success' ? '✓' : '!'}</span><div><strong>{toast.title}</strong><p>{toast.detail}</p></div><button type="button" onClick={() => setToast(null)} aria-label="Dismiss notification">Got it</button></div>}</div>;
}
async function api(path: string, options?: RequestInit) { const r = await fetch(path, options); const body = await r.json(); if (!r.ok) throw new Error(body.error || 'Request failed'); return body; }
const names: Record<string,string> = { title: 'Title', shortText: 'Short description', 'hero Image': 'Service card image', 'about Title': 'About heading', 'about Text': 'About paragraphs', 'gallery Images': 'Gallery photos', src: 'Photo', alt: 'Photo description', name: 'Name', phone: 'Phone number', email: 'Email address', whatsapp: 'WhatsApp number (include country code)', text: 'Description', image: 'Image', eyebrow: 'Small heading', 'seo Title': 'Google search title', 'meta Description': 'Google search description', slug: 'Page address', number: 'Display number' };
function niceLabel(label: string) {
  if (label === 'HomePage.heroImage') return 'Main banner image';
  if (label === 'HomePage.image.50') return 'Free pickup truck image';
  if (label === 'HomePage.image.51') return 'What we collect image';
  if (/\\.alt\\./.test(label)) return 'Image description';
  if (/\\.placeholder\\./.test(label)) return 'Example text: ' + (defaultTexts[label] || '');
  if (/\\.text\\./.test(label)) return (defaultTexts[label] || 'Text').trim();
  return names[label] || label;
}
function Editor({ value, onChange, label }: { value: unknown; onChange: (v: unknown) => void; label: string }) {
  const [busy, setBusy] = useState(false); const [error, setError] = useState('');
  if (Array.isArray(value)) {
    const add = () => {
      let next: unknown = '';
      if (label === 'Services') next = { ...JSON.parse(JSON.stringify(defaultServices[0])), slug: 'new-service-' + Date.now().toString(36), title: 'New service' };
      else if (label === 'Process steps') next = [String(value.length + 1).padStart(2,'0'),'New step','Describe this step'];
      else if (/gallery/i.test(label)) next = { src: '', alt: '', fit: 'contain' };
      else if (/sections/i.test(label)) next = { title: 'New section', text: '', image: '' };
      else if (label === 'Videos') next = { url: '', title: '' };
      else if (label === 'Google reviews') next = { name: '', quote: '', rating: 5 };
      else if (/items/i.test(label)) next = { name: 'New item', image: '' };
      onChange([...value,next]);
    };
    return <div className="admin-array"><h3>{niceLabel(label)}</h3>{value.map((entry,i) => {
      const item = entry && typeof entry === 'object' && !Array.isArray(entry) ? entry as Record<string,unknown> : null;
      const title = String(item?.title || item?.name || (/gallery/i.test(label) ? 'Photo ' + (i+1) : Array.isArray(entry) ? entry[1] || 'Step ' + (i+1) : 'Paragraph ' + (i+1)));
      return <details className="admin-entry" key={i}><summary>{title}<small>Click to edit</small></summary><Editor label={Array.isArray(entry) ? 'Step' : 'Item'} value={entry} onChange={v => onChange(value.map((x,j) => j===i?v:x))} /><div className="admin-row"><button type="button" disabled={i===0} onClick={() => {const next=[...value];[next[i-1],next[i]]=[next[i],next[i-1]];onChange(next);}}>Move up</button><button type="button" onClick={() => { if(confirm('Remove this item?')) onChange(value.filter((_,j)=>j!==i)); }}>Remove</button></div></details>;
    })}<button type="button" onClick={add}>{label==='Services'?'Add a service':/gallery/i.test(label)?'Add a photo':/sections/i.test(label)?'Add a section':/paragraph|about Text/i.test(label)?'Add a paragraph':'Add an item'}</button></div>;
  }
  if(value && typeof value === 'object') {
    const entries=Object.entries(value).filter(([k,v])=>!['icon','collectItems','whoFor','number'].includes(k)&&v!==undefined);
    const advanced=entries.filter(([k])=>['slug','seoTitle','metaDescription'].includes(k));
    const field=([k,v]:[string,unknown])=><Editor key={k} label={k.replace(/([A-Z])/g,' $1')} value={v} onChange={next=>onChange({...value,[k]:next})} />;
    return <div className="admin-fields">{entries.filter(([k])=>!['slug','seoTitle','metaDescription'].includes(k)).map(field)}{advanced.length>0&&<details className="admin-advanced"><summary>Search settings &amp; page address (optional)</summary>{advanced.map(field)}</details>}</div>;
  }
  if(label==='fit') return <label className="admin-field"><span>How this photo appears</span><select value={String(value||'contain')} onChange={e=>onChange(e.target.value)}><option value="contain">Show the whole image (best for posters)</option><option value="cover">Fill the photo tile (best for photos)</option></select></label>;
  const str=String(value??'');const image=/hero image|heroImage|^src$|^image$|image\\.|logo/i.test(label);
  return <div className="admin-field"><label><span>{niceLabel(label)}</span>{!image&&<textarea rows={str.length<90?2:4} value={str} onChange={e=>onChange(e.target.value)} />}</label>{image&&<div className="admin-photo-field">{str?<img className="admin-image-preview" src={str} alt="Selected image" />:<p>No image selected</p>}<label className="admin-upload-button">{busy?'Uploading…':'Upload / replace image'}<input type="file" accept="image/jpeg,image/png,image/webp,image/gif" disabled={busy} onChange={async e=>{const file=e.target.files?.[0];if(!file)return;setBusy(true);setError('');try{const form=new FormData();form.append('file',await prepareImageUpload(file));const result=await api('/api/upload',{method:'POST',body:form});onChange(result.url);notifyToast('success','Image uploaded','Click Save changes to publish this image on your website.');}catch(e){setError((e as Error).message);notifyToast('error','Image upload failed',(e as Error).message);}finally{setBusy(false);}}} /></label><small>Choose a photo from your computer. Maximum 5 MB.</small>{str&&<button type="button" onClick={()=>{if(confirm('Remove this photo? The original icon will be shown until a new photo is uploaded.'))onChange('');}}>Remove photo</button>}{error&&<small role="alert">{error}</small>}</div>}</div>;
}
const menuNames: Record<string,string> = { HomePage:'Homepage', 'Additional sections':'Add homepage sections', Services:'Services & photos', 'Collection items':'What we collect', Videos:'YouTube videos', Reviews:'Google reviews', 'Process steps':'How it works', Settings:'Contact details & logo', Layout:'Header & footer', ServicePage:'Service page headings', PickupForm:'Booking form wording', Media:'Uploaded photos', Enquiries:'Pickup enquiries', Blog:'Blog articles' };
function homepageGroup(key: string) {
  if(key==='HomePage.heroImage')return 'Main banner';
  if(key==='HomePage.image.50'||key==='HomePage.alt.48')return 'Free pickup';
  if(key==='HomePage.image.51'||key==='HomePage.alt.49')return 'What we collect';
  const n=Number(key.split('.').pop());
  return n<=12?'Main banner':n<=17?'Free pickup':n<=25?'Booking section':n<=30?'Services introduction':n<=34?'How it works':n<=39?'Highlights':'What we collect';
}
export default function Admin() {
  const [signedIn,setSignedIn] = useState(false), [password,setPassword] = useState(''), [content,setContent] = useState<SiteContent>(initial), [tab,setTab] = useState('HomePage'), [message,setMessage] = useState(''), [busy,setBusy] = useState(false), [dirty,setDirty] = useState(false);
  const [media,setMedia] = useState<{url:string;name:string}[]>([]), [enquiries,setEnquiries] = useState<Record<string,string>[]>([]), [cursor,setCursor] = useState<string | null>(null);
  const load = async () => { const saved = await api('/api/content'); const cleanServices = (saved.services || initial.services).map((service: any) => ({ ...service, shortText: String(service.shortText || '').replace(/,?\s*printers?(?:\s*(?:and|&)\s*scanners?)?/gi,''), metaDescription: String(service.metaDescription || '').replace(/,?\s*printers?(?:\s*(?:and|&)\s*scanners?)?/gi,''), aboutText: service.aboutText?.map((line: string) => line.replace(/,?\s*printers?(?:\s*(?:and|&)\s*scanners?)?/gi,'')) || [], collectItems: service.collectItems?.filter((item: {name:string})=>!/\b(printers?|scanners?)\b/i.test(item.name)) || [] })); setContent({ ...initial,...saved,legalPages: { ...initial.legalPages, ...saved.legalPages },services:cleanServices,collectionItems: (saved.collectionItems ?? initial.collectionItems).map((item: {name:string;image?:string}) => ({...item, image: item.image ?? ''})).filter((item: {name:string}) => !['servers & racks','servers','rack-mounted hardware','circuit boards'].includes(item.name.trim().toLowerCase()) && !/printers?|scanners?/i.test(item.name)),texts:{ ...defaultTexts,...saved.texts } }); setDirty(false); };
  useEffect(() => { api('/api/session').then(() => { setSignedIn(true); return load(); }).catch(() => {}); }, []);
  useEffect(() => { const handler = (event: BeforeUnloadEvent) => { if(dirty) { event.preventDefault(); event.returnValue = ''; } }; window.addEventListener('beforeunload',handler); return () => window.removeEventListener('beforeunload',handler); }, [dirty]);
  const change = (next: SiteContent) => { setContent(next); setDirty(true); setMessage('Unsaved changes'); };
  async function list(which: string, more = false) { try { const result = await api('/api/' + which + (more && cursor ? '?cursor=' + encodeURIComponent(cursor) : '')); if(which === 'media') setMedia(old => more ? [...old,...result.items] : result.items); else setEnquiries(old => more ? [...old,...result.items] : result.items); setCursor(result.cursor); } catch(e) { setMessage((e as Error).message); } }
  if(!signedIn) return <main className="admin-shell admin-login"><form onSubmit={async e => { e.preventDefault(); setBusy(true); try { await api('/api/login',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({password})}); setPassword(''); await load(); setSignedIn(true); setMessage(''); } catch(e) { setMessage((e as Error).message); } finally { setBusy(false); } }}><h1>Website admin</h1><p>Donna’s IT Solutions</p><label>Password<input type="password" autoComplete="current-password" required value={password} onChange={e => setPassword(e.target.value)} /></label><button disabled={busy}>{busy ? 'Signing in…' : 'Sign in'}</button><p role="alert">{message}</p><a href="/">Back to website</a></form></main>;
  const groups = ['HomePage','Additional sections','Services','Collection items','Videos','Reviews','Process steps','Settings','Layout','ServicePage','PickupForm','Media','Enquiries','Blog','Legal pages'];
  return <main className="admin-shell"><Toast /><header className="admin-toolbar"><div><h1>Website admin</h1><small>{dirty ? 'Unsaved changes' : 'Content loaded'}</small></div><div className="admin-row"><a href="/" target="_blank" rel="noreferrer">View website</a><button disabled={busy || tab === 'Blog'} onClick={async () => { setBusy(true); try { await api('/api/content',{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify(content)}); setDirty(false); setMessage('All changes saved.'); notifyToast('success', 'Changes saved successfully', 'Your website has been updated. Changes may take up to a minute to appear everywhere.'); } catch(e) { setMessage((e as Error).message); notifyToast('error', 'Changes could not be saved', (e as Error).message + ' Your edits are still here. Please try again.'); } finally { setBusy(false); } }}>{tab === 'Blog' ? 'Use article controls below' : busy ? 'Saving…' : 'Save changes'}</button><button onClick={async () => { if(dirty && !confirm('Discard unsaved changes?')) return; await api('/api/logout',{method:'POST'}); setSignedIn(false); }}>Sign out</button></div></header><p className="admin-status" role="status">{message}</p><div className="admin-workspace"><nav>{groups.map(group => <button className={tab === group ? 'active' : ''} key={group} onClick={() => { setTab(group); setCursor(null); if(group === 'Media' || group === 'Enquiries') void list(group.toLowerCase()); }}>{menuNames[group]}</button>)}<button onClick={() => { const blob = new Blob([JSON.stringify(content,null,2)],{type:'application/json'}); const url = URL.createObjectURL(blob); const a = document.createElement('a'); a.href=url; a.download='website-content-backup.json'; a.click(); URL.revokeObjectURL(url); }}>Export backup</button><label>Restore backup<input type="file" accept="application/json" onChange={async e => { try { const file=e.target.files?.[0]; if(file) { const parsed=JSON.parse(await file.text()); if(!parsed.texts || !Array.isArray(parsed.services)) throw new Error('Invalid backup'); change(parsed); } } catch(e) { setMessage((e as Error).message); } }} /></label></nav><section className="admin-editor"><h2>{menuNames[tab]}</h2><p className="admin-help">{tab === 'Blog' ? 'Blog articles save separately. Use Save draft or Publish article in the article editor below.' : 'Open a section, make your changes, then click Save changes at the top.'}</p>{tab === 'Additional sections' ? <Editor label="Additional sections" value={content.extraSections} onChange={v => change({...content,extraSections:v as SiteContent['extraSections']})} /> : tab === 'Services' ? <Editor label="Services" value={content.services} onChange={services => change({...content,services:services as unknown[]})} /> : tab === 'Videos' ? <><p>Paste a YouTube video link and give it a title. Add, reorder or remove videos here.</p><Editor label="Videos" value={content.videos || []} onChange={v=>change({...content,videos:v as NonNullable<SiteContent['videos']>})}/></> : tab === 'Reviews' ? <><p>Enter genuine five-star Google reviews only. Copy the reviewer's public name and exact review text from Google. Reviews are not automatically synced.</p><label className="admin-field"><span>Google reviews link</span><input value={content.googleReviewsUrl || ''} onChange={e=>change({...content,googleReviewsUrl:e.target.value})}/></label><Editor label="Google reviews" value={content.reviews || []} onChange={v=>change({...content,reviews:v as NonNullable<SiteContent['reviews']>})}/></> : tab === 'Legal pages' ? <div className="admin-legal-pages"><p>Add the approved policy text below. Separate paragraphs with a blank line. Save changes to publish the content on its own page.</p>{([['privacyPolicy','Privacy Policy','/#/privacy-policy'],['termsConditions','Terms & Conditions','/#/terms-and-conditions']] as const).map(([key,title,url])=><section className="admin-legal-editor" key={key}><h3>{title}</h3><a href={url} target="_blank" rel="noreferrer">View public page ↗</a><label className="admin-field"><span>{title} text</span><textarea rows={16} value={content.legalPages?.[key] || ''} placeholder={'Paste your approved ' + title.toLowerCase() + ' here…'} onChange={e=>change({...content,legalPages:{privacyPolicy:content.legalPages?.privacyPolicy || '',termsConditions:content.legalPages?.termsConditions || '',[key]:e.target.value}})} /></label></section>)}</div> : tab === 'Collection items' ? <Editor label="Collection items" value={content.collectionItems} onChange={v => change({...content,collectionItems:v as SiteContent['collectionItems']})} /> : tab === 'Process steps' ? <Editor label="Process steps" value={content.processSteps} onChange={v => change({...content,processSteps:v as string[][]})} /> : tab === 'Settings' ? <><Editor label="Contact settings" value={content.settings} onChange={v => change({...content,settings:v as SiteContent['settings']})} /><Editor label="Logo" value={content.texts['Settings.logo']} onChange={v => change({...content,texts:{...content.texts,'Settings.logo':String(v)}})} /></> : tab === 'Blog' ? <BlogManager /> : tab === 'Media' ? <><p>Upload or replace photos in their website section. To permanently delete an uploaded photo, remove it from the website and save first, then click Delete photo here.</p><div className="admin-media">{media.map(item => <article key={item.url}><img src={item.url} alt={item.name} /><p>{item.name}</p><button type="button" disabled={busy} onClick={async () => {
  if(dirty) { notifyToast('error','Save your changes first','Save or discard your edits before deleting uploaded photos.'); return; }
  if(!confirm('Permanently delete this uploaded photo? This cannot be undone.')) return;
  setBusy(true);
  try { await api('/api/media/' + item.url.split('/').pop(), { method:'DELETE' }); setMedia(old => old.filter(photo => photo.url !== item.url)); notifyToast('success','Photo deleted','The uploaded photo has been removed from your media library.'); }
  catch(e) { notifyToast('error','Photo could not be deleted',(e as Error).message); }
  finally { setBusy(false); }
}}>Delete photo</button></article>)}</div>{cursor && <button onClick={() => void list('media',true)}>Load more</button>}</> : tab === 'Enquiries' ? <><p>Pickup enquiries submitted through the website. Email notifications are not configured.</p>{enquiries.map(item => <article className="admin-entry" key={item.id}>{Object.entries(item).filter(([k]) => !['website','id'].includes(k)).map(([k,v]) => <p key={k}><strong>{k}: </strong>{v}</p>)}</article>)}{!enquiries.length && <p>No enquiries yet.</p>}{cursor && <button onClick={() => void list('enquiries',true)}>Load more</button>}</> : <>{tab==='HomePage'?['Main banner','Free pickup','Booking section','Services introduction','How it works','Highlights','What we collect'].map(group=><details className="admin-entry" key={group}><summary>{group}<small>Click to edit</small></summary>{Object.entries(content.texts).filter(([k])=>k.startsWith('HomePage.')&&homepageGroup(k)===group).map(([k,v])=><Editor key={k} label={k} value={v} onChange={next=>change({...content,texts:{...content.texts,[k]:String(next)}})} />)}</details>):Object.entries(content.texts).filter(([k])=>k.startsWith(tab+'.')).map(([k,v])=><Editor key={k} label={k} value={v} onChange={next=>change({...content,texts:{...content.texts,[k]:String(next)}})} />)}</>}</section></div></main>;
}

