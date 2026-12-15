import {test} from 'node:test'
import assert from 'node:assert/strict'
import {previewOrigin,callbackConfig} from '../scripts/allow-admin-preview.mjs'
const preview='https://memorial-test123-mohcineboutahiris-projects.vercel.app'
test('Callback Preview : refus des origines étrangères, production, chemins, ports et wildcard',()=>{
 assert.equal(previewOrigin(preview),preview)
 for(const url of ['https://evil.example','https://memorial-indol.vercel.app',preview+'/callback',preview+'?code=x',preview+'#fragment',preview.replace('https:','http:'),preview+':444','https://memorial-*-mohcineboutahiris-projects.vercel.app'])assert.throws(()=>previewOrigin(url))
})
test('Callback Preview : liste existante conservée, modification limitée aux redirections et ajout idempotent',()=>{
 const original={site_url:'https://memorial-indol.vercel.app',additional_redirect_urls:['https://memorial-indol.vercel.app/**','https://memorial-old123-mohcineboutahiris-projects.vercel.app/**']}
 const next=callbackConfig(original,preview)
 assert.deepEqual(Object.keys(next.auth),['additional_redirect_urls'])
 assert.deepEqual(next.auth.additional_redirect_urls,[...original.additional_redirect_urls,preview+'/**'])
 assert.deepEqual(callbackConfig({...original,additional_redirect_urls:next.auth.additional_redirect_urls},preview),next)
 assert.equal(original.additional_redirect_urls.length,2)
 assert.throws(()=>callbackConfig({...original,site_url:'https://evil.example'},preview))
})
