import {createClient} from '@supabase/supabase-js'
import QRCode from 'qrcode'
import jsQR from 'jsqr'
import {PNG} from 'pngjs'
import {mkdir,writeFile} from 'node:fs/promises'
import {chromium} from '@playwright/test'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
const raw=process.env.VITE_PUBLIC_SITE_URL||process.argv[2]
if(!raw)throw new Error('Indiquez VITE_PUBLIC_SITE_URL ou le domaine de production en argument.')
const origin=new URL(raw).origin
if(!origin.startsWith('https://')||origin.includes('localhost')||origin.includes('-git-'))throw new Error('Utilisez le domaine HTTPS stable de production.')
const s=createClient(process.env.VITE_SUPABASE_URL,process.env.VITE_SUPABASE_PUBLISHABLE_KEY)
const{data,error}=await s.from('qr_codes').select('code,etapes!inner(titre,statut,enquetes!inner(statut))').eq('actif',true).eq('etapes.statut','publie').eq('etapes.enquetes.statut','publie').order('code')
if(error)throw error
const out=resolve('public/qr-codes');await mkdir(out,{recursive:true});let articles='';const manifest=[]
const esc=s=>s.replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
for(const r of data){const link=origin+'/#/e/'+encodeURIComponent(r.code);const options={width:1200,margin:4,errorCorrectionLevel:'M'};const png=await QRCode.toBuffer(link,options),svg=await QRCode.toString(link,{...options,type:'svg'});const image=PNG.sync.read(png),decoded=jsQR(new Uint8ClampedArray(image.data),image.width,image.height);if(decoded?.data!==link)throw new Error('Décodage QR incorrect : '+r.code);await writeFile(out+'/'+r.code+'.png',png);await writeFile(out+'/'+r.code+'.svg',svg);manifest.push({code:r.code,title:r.etapes.titre,url:link,decoded:true});articles+=`<article><img src="${r.code}.svg" alt="QR vers ${esc(r.etapes.titre)}"><div><h2>${esc(r.etapes.titre)}</h2><p><a href="${esc(link)}">${esc(link)}</a></p><nav class="controls" aria-label="Télécharger le QR ${r.code}"><a href="${r.code}.png" download>PNG haute résolution</a><a href="${r.code}.svg" download>SVG</a></nav></div></article>`}
const html=`<!doctype html><html lang="fr"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Memorial — planche QR</title><style>@page{size:A4;margin:12mm}body{font-family:Arial;color:#1e293b;max-width:850px;margin:24px auto;padding:0 12px}h1{font-size:24px}article{display:flex;align-items:center;gap:24px;break-inside:avoid;border-bottom:1px solid #ddd;padding:8px}img{width:125px;height:125px}h2{font-size:17px}p{font-size:12px;overflow-wrap:anywhere}a{color:#315d50}.controls{display:flex;flex-wrap:wrap;gap:12px;margin:12px 0}.controls a,button{padding:10px;border:1px solid #315d50;border-radius:4px;background:white;color:#315d50;font:inherit;cursor:pointer}@media print{body{margin:0;padding:0}.controls{display:none}a{color:inherit;text-decoration:none}}@media(max-width:480px){article{gap:12px}img{width:100px;height:100px}}</style><h1>Les Traces de la Mémoire</h1><p>Fort de Romainville · Scannez le QR de votre étape. La visite est accessible sans compte.</p><nav class="controls" aria-label="Planche QR"><button id="print">Imprimer la planche A4</button><a href="planche-memorial.pdf" download>Télécharger le PDF A4</a></nav>${articles}<script src="print.js" defer></script></html>`
await writeFile(out+'/print.js',"document.getElementById('print').addEventListener('click',()=>window.print());\n")
await writeFile(out+'/index.html',html);await writeFile(out+'/manifest.json',JSON.stringify(manifest,null,2)+'\n')
const browser=await chromium.launch({channel:'chrome',headless:true});try{const p=await browser.newPage();await p.goto(pathToFileURL(out+'/index.html').href);await p.pdf({path:out+'/planche-memorial.pdf',format:'A4',printBackground:true,preferCSSPageSize:true})}finally{await browser.close()}
console.log(JSON.stringify({origin,count:data.length,decoded:manifest.every(m=>m.decoded),out,pdf:'planche-memorial.pdf'}))
