import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {chromium} from '@playwright/test';

test('E-mails : liens de sécurité conservés, français et affichage mobile sans débordement', async () => {
 const root=new URL('../supabase/templates/',import.meta.url);
 const manifest=JSON.parse(await readFile(new URL('manifest.json',root),'utf8'));
 assert.deepEqual(manifest.map(t=>t.id).sort(),['confirmation','email_change','invite','magic_link','recovery']);
 const browser=await chromium.launch({channel:'chrome',headless:true});
 try {
  for(const entry of manifest){
   const html=await readFile(new URL(entry.file,root),'utf8');
   for(const variable of entry.requiredVariables) assert.ok(html.includes(`{{ .${variable} }}`),`${entry.id}: ${variable}`);
   assert.doesNotMatch(html,/<script|<iframe|on(?:click|load|error)\s*=/i);
   assert.match(html,/<html lang="fr"/);
   const rendered=html.replaceAll('{{ .ConfirmationURL }}','https://example.invalid/security-link').replaceAll('{{ .SiteURL }}','https://example.invalid').replaceAll('{{ .NewEmail }}','nouvelle-adresse@example.invalid');
   for(const width of [320,390,1024]){
    const page=await browser.newPage({viewport:{width,height:900}});
    await page.setContent(rendered);
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),`${entry.id}: largeur ${width}`);
    const action=page.locator('a[href="https://example.invalid/security-link"]');
    assert.ok(await action.count()>0);
    assert.ok(await action.first().isVisible());
    await page.close();
   }
  }
 } finally {await browser.close();}
});
