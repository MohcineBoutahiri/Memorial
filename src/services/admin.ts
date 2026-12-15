import {ref} from 'vue'
export const qrPreviewOrigin=ref(false)
﻿import { supabase } from './supabase'
import QRCode from 'qrcode'
export const adminTables={enquetes:'enquetes',etapes:'etapes',questions:'etapes',lieux:'lieux',archives:'archives',utilisateurs:'profiles',qr:'qr_codes',parametres:'site_settings'} as const
export async function listAdmin(table:string){
 const selection=table==='etapes'?'*,questions(*,reponses(*))':table==='qr_codes'?'*,etapes(titre,public_id,statut,enquete_id,enquetes(titre,statut))':'*'
 const rows:Record<string,any>[]=[]
 for(let offset=0;;offset+=250){
  const query=table==='profiles'?supabase.rpc('admin_directory_status'):supabase.from(table).select(selection)
  const{data,error}=await query.order('id').range(offset,offset+249)
  if(error)throw new Error('Chargement impossible. Vérifiez vos droits et votre connexion.')
  const batch=(data??[]) as unknown as Record<string,any>[];rows.push(...batch);if(batch.length<250)break
 }
 return rows
}
export async function stats(){
 const counts=[['enquetes',null],['enquetes','publie'],['enquetes','brouillon'],['etapes',null],['archives',null],['profiles',null],['qr_codes','active'],['lieux',null],['questions',null]] as const
 const results=await Promise.all(counts.map(([table,state])=>{let query=supabase.from(table).select('id',{head:true,count:'exact'});if(state==='active')query=query.eq('actif',true);else if(state)query=query.eq('statut',state);return query}))
 if(results.some(r=>r.error))throw new Error('Les statistiques ne sont pas disponibles.')
 return Object.fromEntries(['enquetes','publiees','brouillons','etapes','documents','utilisateurs','qr','lieux','questions'].map((key,i)=>[key,results[i].count??0]))
}
export async function archivePreview(path:string){
 if(path.startsWith('memorial/')){const{data,error}=await supabase.storage.from('memorial-medias').createSignedUrl(path,60);if(error)throw new Error('Aperçu privé indisponible.');return data.signedUrl}
 if(/^\/?(archives|images|assets)\//.test(path)&&!path.includes('..'))return new URL(path.replace(/^\//,''),new URL(import.meta.env.BASE_URL,location.origin)).href
 throw new Error('Ce document ne dispose pas d’un aperçu image autorisé.')
}
export async function saveRecord(table:string,id:string|null,value:Record<string,unknown>){const query=id?supabase.from(table).update(value).eq('id',id):supabase.from(table).insert(value);const{error}=await query.select().single();if(error)throw new Error(error.code==='23505'?'Cet ordre ou cet identifiant existe déjà.':error.message.includes('check')?'Vérifiez les sources, droits et champs obligatoires.':'Enregistrement refusé. Vérifiez les champs et vos droits.');await supabase.from('activity').insert({action:id?'Modification':'Création',entity:table})}
export async function saveStep(id:string|null,values:any,question:any,options:any[]){const{error}=await supabase.rpc('admin_save_step',{p_id:id,p_values:values,p_question:question,p_options:options});if(error)throw new Error('Enregistrement refusé : vérifiez l’ordre, la question et au moins deux réponses dont une correcte.')}
export async function reorderStep(id:string,direction:number){const{error}=await supabase.rpc('admin_reorder_step',{p_id:id,p_direction:direction});if(error)throw new Error('La réorganisation a échoué.')}
export async function uploadArchive(file:File){if(!['image/jpeg','image/png','image/webp'].includes(file.type)||file.size>5242880||file.size<1)throw new Error('Choisissez une image JPEG, PNG ou WebP de moins de 5 Mo.');const bytes=new Uint8Array(await file.slice(0,12).arrayBuffer());const signature=file.type==='image/png'?bytes[0]===137&&bytes[1]===80&&bytes[2]===78&&bytes[3]===71:file.type==='image/jpeg'?bytes[0]===255&&bytes[1]===216&&bytes[2]===255:String.fromCharCode(...bytes.slice(0,4))==='RIFF'&&String.fromCharCode(...bytes.slice(8,12))==='WEBP';if(!signature)throw new Error('Le contenu du fichier ne correspond pas au format annoncé.');const key='memorial/'+crypto.randomUUID()+'.'+file.type.split('/')[1];const{error}=await supabase.storage.from('memorial-medias').upload(key,file,{contentType:file.type,upsert:false});if(error)throw new Error('Import refusé. Vérifiez le format et vos permissions.');return key}
export async function productionUrl(){const{data,error}=await supabase.from('site_settings').select('public_url').eq('id',1).single();const raw=data?.public_url||import.meta.env.VITE_PUBLIC_SITE_URL;if(error||!raw)throw new Error('Renseignez le domaine public de production dans Paramètres avant d’exporter les QR.');const url=new URL(raw);if(url.protocol!=='https:'||url.hostname==='localhost'||url.hostname.includes('-git-'))throw new Error('Une URL HTTPS de production est nécessaire.');return url.origin}
export async function qrLink(code:string){return(qrPreviewOrigin.value?location.origin:await productionUrl())+'/#/e/'+encodeURIComponent(code)}
export async function qrSvg(link:string){return QRCode.toString(link,{type:'svg',errorCorrectionLevel:'M',margin:4,width:320})}
export function download(data:Blob|string,name:string){const url=typeof data==='string'?data:URL.createObjectURL(data);const a=document.createElement('a');a.href=url;a.download=name;a.click();if(typeof data!=='string')setTimeout(()=>URL.revokeObjectURL(url),1000)}
export async function exportQr(code:string,format:'svg'|'png'){const link=await qrLink(code);if(format==='svg')download(new Blob([await qrSvg(link)],{type:'image/svg+xml'}),'memorial-'+code+'.svg');else download(await QRCode.toDataURL(link,{width:800,margin:4,errorCorrectionLevel:'M'}),'memorial-'+code+'.png')}
export function escapeHtml(text:string){return text.replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]!))}
export async function printableQrs(rows:any[]){const base=await productionUrl();const html=(await Promise.all(rows.map(async r=>{const url=base+'/#/e/'+encodeURIComponent(r.code);return`<article>${await qrSvg(url)}<div><h2>${escapeHtml(r.etapes?.titre||r.code)}</h2><p>${escapeHtml(url)}</p></div></article>`}))).join('');download(new Blob([`<!doctype html><html lang="fr"><meta charset="utf-8"><title>Memorial — QR codes</title><style>@page{size:A4;margin:12mm}body{font-family:Arial;color:#1e293b}article{display:flex;align-items:center;gap:24px;break-inside:avoid;border-bottom:1px solid #ccc;padding:8px}svg{width:125px;height:125px}p{font-size:12px;overflow-wrap:anywhere}</style><h1>Les Traces de la Mémoire</h1><p>Fort de Romainville · planche de QR codes</p>${html}</html>`],{type:'text/html'}),'memorial-planche-qr.html')}
