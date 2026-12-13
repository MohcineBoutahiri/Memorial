import {chromium,expect} from '@playwright/test';
import {mkdir} from 'node:fs/promises';
const stage=process.argv[2];if(!['avant','apres'].includes(stage))throw Error('avant ou apres requis');
const base=process.env.ADMIN_CAPTURE_BASE_URL||'http://localhost:5176';
const browser=await chromium.launch({channel:'chrome',headless:true});
try{
 const page=await browser.newPage();
 await page.goto(base+'/#/connexion?redirect=/admin');
 await page.getByRole('button',{name:'Se connecter par e-mail',exact:true}).click();
 await page.getByLabel('Adresse e-mail',{exact:true}).fill(process.env.E2E_ADMIN_EMAIL);
 await page.getByLabel('Mot de passe',{exact:true}).fill(process.env.E2E_ADMIN_PASSWORD);
 await page.getByRole('button',{name:'Me connecter',exact:true}).click();
 await expect(page.getByRole('heading',{name:'Tableau de bord',exact:true})).toBeVisible({timeout:30000});
 await mkdir('docs/admin/captures',{recursive:true});
 for(const [width,height]of [[1920,1080],[1440,900],[768,1024],[390,844]]){
  await page.setViewportSize({width,height});
  for(const section of (stage==='apres'?['dashboard','enquetes','archives','etapes','questions','lieux','qr']:['dashboard','enquetes','archives'])){
   await page.goto(base+'/#/admin'+(section==='dashboard'?'':'/'+section));
   await expect(page.locator('.admin-main h1')).toHaveText(({dashboard:'Tableau de bord',enquetes:'Enquêtes',archives:'Archives et médias',etapes:'Étapes',questions:'Questions',lieux:'Lieux et carte',qr:'QR codes'})[section]);
   await expect(page.getByText('Chargement des données Supabase…',{exact:true})).not.toBeVisible({timeout:30000});
   await expect(page.locator('.admin-main h1')).toBeVisible();
   await page.screenshot({path:`docs/admin/captures/${stage}-${section}-${width}.png`,fullPage:true});
  }
 }
 console.log('ADMIN_SCREENSHOTS_CAPTURED_'+stage);
}catch{console.error('ADMIN_CAPTURE_FAILED');process.exitCode=1;}finally{await browser.close();}
