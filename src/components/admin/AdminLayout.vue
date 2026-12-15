<script setup lang="ts">
import {computed,nextTick,onBeforeUnmount,ref,watch} from 'vue'
import {useRoute,useRouter} from 'vue-router'
import {PanelLeftClose,Menu,ChevronRight,ExternalLink,LogOut,UserRound,ChevronDown,X} from '@lucide/vue'
import {authUser} from '../../services/auth'
import AdminAvatar from './AdminAvatar.vue'
import {listAdmin} from '../../services/admin'
import {Search,Plus,Landmark} from '@lucide/vue'
import {navigation,adminPath} from '../../admin/navigation'
const props=defineProps<{section:string;title:string}>()
defineEmits<{logout:[]}>()
const createMenu=ref<HTMLDetailsElement>()
const router=useRouter(),globalSearch=ref(''),searchResults=ref<any[]>([]),searchBusy=ref(false),searchError=ref('')
let searchVersion=0
async function findContent(){const version=++searchVersion;searchResults.value=[];searchError.value='';if(!globalSearch.value.trim())return;searchBusy.value=true;try{const tables=['enquetes','etapes','archives','lieux','profiles','qr_codes'];const results=await Promise.all(tables.map(async(table)=>{const rows=await listAdmin(table);return rows.filter(r=>[r.titre,r.nom,r.display_name,r.email,r.code].filter(Boolean).join(' ').toLocaleLowerCase('fr').includes(globalSearch.value.trim().toLocaleLowerCase('fr'))).slice(0,5).map(r=>({id:r.id,label:r.titre||r.nom||r.display_name||r.email||r.code,section:table==='profiles'?'utilisateurs':table==='qr_codes'?'qr':table}))}));if(version===searchVersion)searchResults.value=results.flat()}catch{if(version===searchVersion)searchError.value='Recherche indisponible. Réessayez.'}finally{if(version===searchVersion)searchBusy.value=false}}
const route=useRoute(),mobile=ref(false),sidebar=ref<HTMLElement>(),mobileToggle=ref<HTMLButtonElement>(),account=ref<HTMLDetailsElement>()
const collapsed=ref(false)
try{collapsed.value=localStorage.getItem('memorial:admin-sidebar')==='reduced'}catch{}
watch(collapsed,value=>{try{localStorage.setItem('memorial:admin-sidebar',value?'reduced':'open')}catch{}})
const name=computed(()=>authUser.value?.name||'Mon compte')
const initials=computed(()=>name.value.split(/\s+/).slice(0,2).map(s=>s[0]).join('').toUpperCase())
async function openNavigation(){mobile.value=true;await nextTick();sidebar.value?.querySelector<HTMLButtonElement>('button')?.focus()}
async function closeNavigation(){mobile.value=false;await nextTick();mobileToggle.value?.focus()}
function focusContent(){document.getElementById('admin-content')?.focus()}
function keyboard(e:KeyboardEvent){
 if(e.key==='Escape'){globalSearch.value='';searchVersion++;if(createMenu.value?.open){createMenu.value.open=false;createMenu.value.querySelector('summary')?.focus()}if(mobile.value)closeNavigation();if(account.value?.open){account.value.open=false;account.value.querySelector('summary')?.focus()}}
 if(e.key==='Tab'&&mobile.value){const nodes=[...sidebar.value!.querySelectorAll<HTMLElement>('a,button')];const first=nodes[0],last=nodes[nodes.length-1];if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus()}else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus()}}
}
watch(()=>route.fullPath,async()=>{mobile.value=false;if(account.value)account.value.open=false;await nextTick();document.getElementById('admin-content')?.focus()})
document.addEventListener('keydown',keyboard)
onBeforeUnmount(()=>document.removeEventListener('keydown',keyboard))
</script>
<template>
 <div class="admin-shell" :class="{collapsed,'mobile-open':mobile}">
  <a class="admin-skip" href="#admin-content" @click.prevent="focusContent">Aller au contenu</a>
  <button v-if="mobile" class="admin-scrim" aria-label="Fermer la navigation" @click="closeNavigation"/>
  <aside id="admin-navigation" ref="sidebar" class="admin-sidebar" :class="{visible:mobile}" aria-label="Administration" :role="mobile?'dialog':undefined" :aria-modal="mobile?true:undefined">
   <div class="admin-brand"><span class="brand-mark"><Landmark :size="25"/></span><span class="nav-label">Memorial<small>ESPACE ÉDITORIAL</small></span><button class="mobile-close" aria-label="Fermer le menu" @click="closeNavigation"><X :size="20"/></button></div>
   <nav aria-label="Sections de l’administration">
    <section v-for="group in navigation" :key="group.label" class="nav-group"><h2 class="nav-label">{{group.label}}</h2>
     <RouterLink v-for="item in group.items" :key="item.id" :to="adminPath(item.id)" :class="{active:section===item.id}" :aria-current="section===item.id?'page':undefined" :aria-label="item.label" :title="item.label"><component :is="item.icon" :size="19" aria-hidden="true"/><span class="nav-label">{{item.label}}</span><span class="nav-tip" aria-hidden="true">{{item.label}}</span></RouterLink>
    </section>
   </nav>
   <div class="sidebar-bottom"><h2 class="nav-label">Compte</h2><RouterLink to="/admin/profil" aria-label="Mon profil" title="Mon profil"><UserRound :size="18"/><span class="nav-label">Mon profil</span></RouterLink><RouterLink to="/" aria-label="Voir le site public" title="Voir le site public"><ExternalLink :size="18"/><span class="nav-label">Voir le site public</span></RouterLink><button aria-label="Déconnexion" title="Déconnexion" @click="$emit('logout')"><LogOut :size="18"/><span class="nav-label">Déconnexion</span></button></div>
  </aside>
  <div class="admin-workspace" :inert="mobile?true:undefined">
   <header class="admin-navbar">
    <button class="admin-icon sidebar-toggle" :aria-label="collapsed?'Développer la navigation':'Réduire la navigation'" :aria-expanded="!collapsed" aria-controls="admin-navigation" @click="collapsed=!collapsed"><PanelLeftClose :size="20"/></button>
    <button ref="mobileToggle" class="admin-icon mobile-toggle" aria-label="Ouvrir la navigation" :aria-expanded="mobile" aria-controls="admin-navigation" @click="openNavigation"><Menu :size="20"/></button>
    <div class="navbar-location"><nav aria-label="Fil d’Ariane"><RouterLink to="/admin">Administration</RouterLink><ChevronRight :size="13"/><span>{{title}}</span></nav><strong>{{title}}</strong></div>
    <div class="global-search"><form class="admin-search" role="search" @submit.prevent="findContent"><Search :size="17"/><input v-model="globalSearch" aria-label="Recherche globale" placeholder="Rechercher dans Memorial…" @keydown.esc="globalSearch='';searchVersion++"><button class="admin-icon" type="submit" aria-label="Lancer la recherche"><ChevronRight :size="16"/></button></form><div v-if="globalSearch" class="global-results" role="region" aria-label="Résultats de recherche"><p v-if="searchBusy" role="status">Recherche en cours…</p><p v-else-if="searchError" role="alert">{{searchError}}</p><template v-else><RouterLink v-for="result in searchResults" :key="result.section+result.id" :to="{path:adminPath(result.section),query:{q:globalSearch}}" @click="globalSearch=''">{{result.label}}<small>{{result.section}}</small></RouterLink><p v-if="!searchResults.length">Saisissez votre recherche puis appuyez sur Entrée.</p></template><button class="admin-btn" @click="globalSearch='';searchVersion++">Fermer</button></div></div><details ref="createMenu" class="admin-account create-menu"><summary class="admin-btn primary"><Plus :size="17"/>Créer un contenu</summary><div class="account-popover"><RouterLink v-for="item in [{id:'enquetes',label:'Nouvelle enquête'},{id:'etapes',label:'Nouvelle étape'},{id:'archives',label:'Nouvelle archive'},{id:'lieux',label:'Nouveau lieu'}]" :key="item.id" :to="adminPath(item.id)+'?create=1'" @click="($event.currentTarget as HTMLElement).closest('details')?.removeAttribute('open')">{{item.label}}</RouterLink><RouterLink to="/admin/qr">Exporter les QR codes</RouterLink></div></details><RouterLink class="public-shortcut" to="/" title="Voir le site public"><ExternalLink :size="17"/><span>Voir le site</span></RouterLink>
    <details ref="account" class="admin-account"><summary><AdminAvatar :name="name" :src="authUser?.avatarUrl"/><span class="account-name">{{name}}<small>Administrateur</small></span><ChevronDown :size="15"/></summary><div class="account-popover"><RouterLink to="/admin/profil"><UserRound :size="17"/>Mon profil</RouterLink><RouterLink to="/"><ExternalLink :size="17"/>Site public</RouterLink><button @click="$emit('logout')"><LogOut :size="17"/>Se déconnecter</button></div></details>
   </header>
   <slot/>
  </div>
 </div>
</template>
