<script setup lang="ts">
import SessionMenu from './SessionMenu.vue'
</script>

<template>
  <div class="auth-shell">
    <header class="auth-heading">
      <div><RouterLink to="/">Les Traces <em>de la</em> Mémoire</RouterLink>
      <p>Espace de compte · Fort de Romainville</p></div>
      <SessionMenu dark-text />
    </header>
    <main id="auth-main" class="auth-card" tabindex="-1"><slot /></main>
    <footer><RouterLink to="/">Revenir à l’accueil du Fort</RouterLink></footer>
  </div>
</template>

<style>
.auth-shell { height: 100dvh; overflow-y: auto; padding: 32px 20px; background: var(--paper); }
.auth-heading, .auth-card, .auth-shell > footer { max-width: 580px; margin: 0 auto; }
.auth-heading { margin-bottom: 24px; display: flex; align-items: start; justify-content: space-between; gap: 16px; }
.auth-heading > div > a { font: 650 25px/1.2 var(--display); color: var(--ink); text-decoration: none; }
.auth-heading p { color: var(--mute); margin: 8px 0 0; }
.auth-card { background: var(--sheet); padding: 28px; border-radius: 8px; box-shadow: var(--shadow); border-top: 5px solid var(--red); }
.auth-card:focus { outline: none; }
.auth-card h1 { font-size: 32px; }
.auth-card p { margin: 12px 0; }
.auth-card form, .auth-fields { display: grid; gap: 16px; }
.auth-card label { display: grid; gap: 6px; font-weight: 600; }
.auth-card input { width: 100%; padding: 12px; border: 1px solid var(--mute); border-radius: 4px; background: white; color: var(--ink); font: inherit; }
.auth-card .auth-error { padding: 12px; background: #fae7e5; border-left: 3px solid var(--red); color: #861b23; }
.auth-card .auth-notice { padding: 12px; border-left: 3px solid var(--plum); background: var(--paper); }
.auth-switch { background: none; border: 0; color: var(--plum); padding: 12px 0; font: inherit; text-decoration: underline; cursor: pointer; }
.auth-card .btn { min-height: 48px; }
.auth-shell > footer { padding-top: 24px; }
@media (max-width: 480px) { .auth-shell { padding: 24px 16px; } .auth-card { padding: 24px 18px; } .auth-heading { flex-wrap: wrap; } }
</style>
