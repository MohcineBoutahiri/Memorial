import {writeFile} from 'node:fs/promises'

const templates = [
 {id:'confirmation', subject:'Confirmez votre adresse — Les Traces de la Mémoire', heading:'Confirmez votre adresse e-mail', action:'Confirmer mon adresse',
  paragraphs:['Bienvenue dans Les Traces de la Mémoire. Confirmez votre adresse pour retrouver votre carnet et votre progression lors de vos prochaines visites.', 'Ouvrez ce lien dans le navigateur utilisé pour créer votre compte. Si le lien ne fonctionne plus, reprenez votre demande depuis le site.'],
  security:'Si vous n’avez pas créé de compte, ignorez ce message. La visite reste accessible sans compte.'},
 {id:'recovery', subject:'Réinitialisez votre mot de passe — Les Traces de la Mémoire', heading:'Choisissez un nouveau mot de passe', action:'Réinitialiser mon mot de passe',
  paragraphs:['Une réinitialisation du mot de passe de votre compte a été demandée. Utilisez le lien ci-dessous pour choisir un nouveau mot de passe.', 'Ouvrez ce lien dans le navigateur utilisé pour faire la demande. Si le lien ne fonctionne plus, demandez-en un nouveau sur l’écran « Mot de passe oublié ».'],
  security:'Si vous n’êtes pas à l’origine de cette demande, ignorez ce message. Votre mot de passe reste inchangé tant que vous n’en choisissez pas un nouveau.'},
 {id:'invite', subject:'Votre invitation — Les Traces de la Mémoire', heading:'Vous êtes invité à rejoindre le projet', action:'Ouvrir mon invitation',
  paragraphs:['Vous avez reçu une invitation à créer un compte sur Les Traces de la Mémoire, le parcours de visite du Fort de Romainville.', 'Cette invitation est personnelle et ne vous attribue aucun droit d’administration. Les accès éditoriaux sont accordés séparément par l’équipe autorisée.'],
  security:'Si vous n’attendiez pas cette invitation, vous pouvez ignorer ce message. Ne transférez pas votre lien personnel.'},
 {id:'email_change', subject:'Confirmez votre changement d’adresse — Les Traces de la Mémoire', heading:'Confirmez votre adresse e-mail', action:'Confirmer le changement',
  paragraphs:['Un changement d’adresse e-mail a été demandé pour votre compte. Nouvelle adresse : <strong>{{ .NewEmail }}</strong>.', 'Vérifiez cette adresse avant de poursuivre. Selon les réglages de sécurité du projet, une confirmation peut être nécessaire sur l’ancienne et sur la nouvelle adresse.'],
  security:'Si vous n’avez pas demandé ce changement, ne cliquez pas sur le lien. Rendez-vous directement sur le site pour vérifier votre compte.'},
 {id:'magic_link', subject:'Votre lien de connexion — Les Traces de la Mémoire', heading:'Retrouvez votre compte', action:'Me connecter',
  paragraphs:['Une connexion par e-mail a été demandée pour votre compte. Ce lien personnel vous permet de poursuivre votre connexion.', 'Ouvrez ce lien dans le navigateur utilisé pour demander la connexion. Il est temporaire et ne peut être utilisé qu’une seule fois.'],
  security:'Si vous n’avez pas demandé ce lien, ignorez ce message. Ne partagez jamais votre lien de connexion.'},
]

function render(t) {
 return `<!doctype html>
<html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light"><title>${t.subject}</title>
<style>@media only screen and (max-width:600px){.email-content{padding:24px 20px!important}.email-title{font-size:26px!important}.email-outer{padding:20px 10px!important}}</style></head>
<body style="margin:0;padding:0;background:#F8F6F0;color:#1E293B;font-family:Arial,Helvetica,sans-serif;-webkit-text-size-adjust:100%">
<div style="display:none;max-height:0;overflow:hidden;mso-hide:all">${t.heading} — Les Traces de la Mémoire.</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:#F8F6F0"><tr><td class="email-outer" align="center" style="padding:36px 16px">
<!--[if mso]><table role="presentation" width="560" cellpadding="0" cellspacing="0" border="0"><tr><td><![endif]-->
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:560px;background:#ffffff;border:1px solid #D8DDD8;border-top:4px solid #B49A65"><tr><td class="email-content" style="padding:36px">
<p style="margin:0 0 12px;color:#334E41;font-size:12px;line-height:18px;letter-spacing:2px">FORT DE ROMAINVILLE</p>
<h1 class="email-title" style="margin:0 0 28px;font-family:Georgia,'Times New Roman',serif;font-size:30px;line-height:38px;font-weight:normal;color:#334E41">Les Traces de la Mémoire</h1>
<h2 style="margin:0 0 18px;font-size:21px;line-height:29px;color:#1E293B">${t.heading}</h2>
<p style="margin:0 0 22px;font-size:16px;line-height:26px">${t.paragraphs[0]}</p>
<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:0 0 24px"><tr><td bgcolor="#334E41" style="background:#334E41;border-radius:4px"><a href="{{ .ConfirmationURL }}" style="display:inline-block;padding:15px 22px;border:1px solid #334E41;font-size:16px;line-height:22px;font-weight:bold;color:#ffffff;text-decoration:none">${t.action}</a></td></tr></table>
<p style="margin:0 0 18px;font-size:15px;line-height:25px">${t.paragraphs[1]}</p>
<p style="margin:0 0 28px;font-size:15px;line-height:25px">${t.security}</p>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr><td style="border-top:1px solid #B49A65;padding-top:20px"><p style="margin:0 0 8px;font-size:13px;line-height:21px;color:#475569">Les Traces de la Mémoire · Fort de Romainville</p><p style="margin:0 0 8px;font-size:12px;line-height:20px;color:#475569">Ne communiquez jamais votre mot de passe ni ce lien personnel.</p><a href="{{ .SiteURL }}" style="font-size:13px;line-height:21px;color:#334E41;text-decoration:underline">Revenir au site</a></td></tr></table>
</td></tr></table><!--[if mso]></td></tr></table><![endif]-->
</td></tr></table></body></html>
`
}
for (const t of templates) await writeFile(`supabase/templates/${t.id}.html`,render(t))
await writeFile('supabase/templates/manifest.json',JSON.stringify(templates.map(({id,subject})=>({id,subject,file:`${id}.html`,requiredVariables:id==='email_change'?['ConfirmationURL','SiteURL','NewEmail']:['ConfirmationURL','SiteURL']})),null,2)+'\n')
console.log('Five French templates generated; no remote configuration changed.')
