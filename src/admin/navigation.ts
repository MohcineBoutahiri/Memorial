import {LayoutDashboard,BookOpen,Layers,MapPin,Image,Users,QrCode,ChartColumn,Settings,MessageCircleQuestion} from '@lucide/vue'
export const navigation=[
 {label:'Gestion des contenus',items:[
  {id:'dashboard',label:'Tableau de bord',icon:LayoutDashboard,description:'Une vue d’ensemble du fonds et de son état de publication.'},
  {id:'enquetes',label:'Enquêtes',icon:BookOpen,description:'Construire les parcours, de la première source à la publication.'},
  {id:'etapes',label:'Étapes',icon:Layers,description:'Structurer les parcours et organiser leur progression.'},
  {id:'lieux',label:'Lieux et carte',icon:MapPin,description:'Situer les étapes sur le plan schématique du Fort.'},
  {id:'questions',label:'Questions',icon:MessageCircleQuestion,description:'Relire les questions, leurs réponses et leurs explications.'},
  {id:'archives',label:'Archives et médias',icon:Image,description:'Documenter les sources, les crédits et les droits de diffusion.'},
  {id:'qr',label:'QR codes',icon:QrCode,description:'Retrouver, télécharger et imprimer les liens du parcours.'},
 ]},
 {label:'Administration',items:[
  {id:'utilisateurs',label:'Utilisateurs',icon:Users,description:'Consulter les profils et gérer les accès autorisés.'},
  {id:'statistiques',label:'Statistiques',icon:ChartColumn,description:'Des indicateurs éditoriaux calculés sur les données enregistrées.'},
  {id:'parametres',label:'Paramètres',icon:Settings,description:'Vérifier le domaine de publication et les exports du parcours.'},
 ]},
]
export const adminItems=navigation.flatMap(group=>group.items)
export const adminPath=(id:string)=>id==='dashboard'?'/admin':'/admin/'+id
