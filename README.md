# Tarbiya — Frontend (Expo / React Native)

Client mobile + web (Expo Router, TypeScript) pour le tuteur IA APC Tarbiya.
Cible iOS, Android et Web (PWA installable) depuis une seule base de code.
Backend attendu : `../tarbiya/` (voir son propre `README.md`/`CLAUDE.md`).

## Démarrer

```bash
npm install
cp .env.example .env   # au minimum, EXPO_PUBLIC_API_URL vers votre backend
npx expo start         # puis 'w' (web), 'i' (iOS), 'a' (Android) — ou npm run web/ios/android
```

Le backend doit tourner (voir `../tarbiya/README.md` — `uvicorn` local ou
`docker compose up` — et si besoin `ENABLE_MOCK_PAYMENT_PROVIDER=1` côté
backend pour tester les webhooks de paiement en local).

### Vérifications

```bash
npx tsc --noEmit          # typecheck
npx eslint .              # lint (voir eslint.config.js)
npx expo export -p web    # build web statique -> dist/ (valide aussi la config PWA)
```

Les trois ont été exécutées avec succès pendant le développement de ce
projet (0 erreur tsc, 0 erreur/warning eslint, export web réussi générant
les 16 routes statiques attendues + `manifest.json`/`sw.js`/icônes copiés
depuis `public/`).

## Architecture

```
src/
  app/                     Expo Router (file-based) — racine du routeur
    _layout.tsx             AuthProvider + Stack racine + gestion du splash screen
    index.tsx                redirection initiale (session restaurée -> dashboard, sinon -> login)
    +html.tsx                 shell HTML custom pour le build web (manifest, theme-color, service worker)
    +not-found.tsx
    (auth)/                  pile non-authentifiée
      login.tsx, register.tsx
    (app)/                   pile authentifiée (garde de session + Tabs adaptatifs au rôle)
      dashboard.tsx           route vers Student/Teacher/Admin/Guardian Dashboard selon le rôle
      tutor.tsx                Tuteur IA + éditeur de code (checkable_claims)
      checkout.tsx             sélection formule + provider, paiement
      profile.tsx
    payment-callback.tsx     retour de Deep Link (Wave/Orange Money) — route top-level
  auth/
    AuthContext.tsx          état de session global, se branche sur src/api/client.ts
    tokenStorage.ts           expo-secure-store (natif) / localStorage (web, fallback documenté)
    roles.ts                 labels FR + mapping rôle backend -> dashboard
  api/
    client.ts                wrapper fetch, ApiError typée, refresh-and-retry sur 401
    config.ts, auth.ts, tutor.ts, billing.ts, students.ts
  components/                Button, TextField, Card, CodeEditor, ChipSelect, RoleBadge, ...
  features/
    dashboard/               StudentDashboard, TeacherDashboard, AdminDashboard, GuardianDashboard
    checkout/                ProviderSelector, useDeepLinkPaymentReturn
  types/api.ts               miroir TypeScript des schémas Pydantic du backend
public/
  manifest.json, sw.js, icon-192.png, icon-512.png   PWA (voir "Web / PWA" ci-dessous)
```

## Authentification & JWT

`src/auth/AuthContext.tsx` gère le cycle de vie complet du token, câblé sur
les endpoints réels du backend (`app/api/v1/auth.py`) :

- `POST /v1/auth/login`, `POST /v1/auth/register` (compte parent uniquement
  — voir la docstring de `src/app/(auth)/register.tsx` sur les endpoints
  `register-staff`/`register-student`, hors périmètre du formulaire public).
- `GET /v1/auth/me` pour résoudre le rôle après connexion.
- `POST /v1/auth/refresh` — `src/api/client.ts` tente automatiquement UN
  rafraîchissement silencieux sur un 401 avant de déconnecter l'utilisateur.

Les jetons sont stockés via `expo-secure-store` (Keychain iOS / Keystore
Android) sur natif ; le web utilise `localStorage` en repli documenté
(`src/auth/tokenStorage.ts`) — moins isolé qu'un enclave sécurisée, mais le
compromis standard pour une session de navigateur, jamais présenté comme
équivalent.

## Tableau de bord adaptatif par rôle

`src/auth/roles.ts` fait correspondre les 6 rôles réels du backend
(`admin_ecole`, `professeur`, `censeur`, `guardian`, `student`,
`super_admin`) aux 3 tableaux de bord demandés (Élève/Enseignant/Admin),
`professeur` et `censeur` partageant le tableau Enseignant. `guardian` a un
écran minimal de repli (voir sa docstring) — ce n'était pas un des 3
demandés, mais c'est un rôle backend réel que le routeur ne pouvait pas
laisser planter.

Les tableaux Élève/Enseignant/Admin sont branchés sur de vraies données
backend (`GET /v1/students/{id}`, `GET /v1/students`) plutôt que des
maquettes — il n'y avait pas besoin d'inventer un stub, ces endpoints
existent déjà et sont exactement les bonnes données à afficher.

### `super_admin` — compte de test plateforme

`super_admin` (backend : `app/domain/tenancy.py`'s `Role.SUPER_ADMIN`) est un
compte d'exploitation/QA sans école, parent ni élève propre, qui doit
pouvoir tester 100% de l'application sans jamais être bloqué par un
abonnement. Côté frontend, ce rôle est traité spécifiquement à trois
endroits :

- `src/app/(app)/_layout.tsx` : l'onglet Tuteur IA lui est toujours visible
  (comme `student`/`guardian`), jamais conditionné à un flag backend qu'un
  client ne peut pas observer.
- `src/app/(app)/tutor.tsx` : le champ `student_id` (désormais requis par le
  backend, voir plus bas) est pré-rempli avec un UUID factice pour
  `super_admin` — son bypass serveur (`app/services/subscription_service.py`)
  ne le lit même jamais — mais reste éditable pour tester un élève réel.
  Un 402 `subscription_required` (n'importe quel autre rôle) s'affiche
  comme une carte « Abonnement requis » dédiée plutôt que la bannière
  d'erreur générique ; structurellement inatteignable pour `super_admin`.
- `src/app/(app)/dashboard.tsx` → `AdminDashboard` (`platformWide` prop) :
  `GET /v1/students` renvoie tous les élèves de toutes les écoles pour ce
  rôle (côté backend), le titre de l'écran change en conséquence — c'est le
  seul tableau de bord qui a un sens pour un compte sans école propre.

`src/auth/roles.ts`'s `isSuperAdmin(role)` est le seul point de vérité
frontend pour ce traitement spécial — jamais un `if (role === 'super_admin')`
dispersé ailleurs.

**Limite assumée** : contrairement au backend qui documente aussi un bypass
`admin_ecole` optionnel (`TARBIYA_DEV_ADMIN_TUTOR_BYPASS`, désactivé par
défaut), le frontend n'active JAMAIS l'onglet Tuteur pour `admin_ecole` —
ce flag est un réglage serveur que le client n'a aucun moyen fiable
d'observer, et afficher un onglet qui échouerait par défaut (403) serait
pire que ne pas l'afficher.

## Tuteur IA + éditeur de code

`src/app/(app)/tutor.tsx` appelle `POST /v1/tutor/generate` (`student`/
`guardian` côté backend, plus `super_admin` sans jamais de contrôle
d'abonnement — voir la section « super_admin » ci-dessus). Le "code editor" demandé est
`src/components/code-editor.tsx` : un éditeur volontairement simple
(TextInput monospace + gouttière de numéros de ligne, sans dépendance
externe), utilisé ici en lecture seule pour afficher les `python_check` que
le Tuteur génère pour chaque `checkable_claims` — exactement le code que
`tarbiya/sandbox/executor.py` exécute sous confinement (AST + bwrap +
rlimits) avant que le Critique ne valide la réponse. Choix de scope
documenté dans le composant : pas de coloration syntaxique ni
d'auto-indentation façon Monaco/CodeMirror — une réponse proportionnée pour
éditer/afficher une assertion Python d'une ligne, pas un IDE complet.

## Paiement (Wave/Orange Money) + Deep Links

`src/app/(app)/checkout.tsx` + `src/features/checkout/` :

1. L'utilisateur choisit une formule (`decouverte`/`eleve`/`famille`/`prepa`)
   et un moyen de paiement (Wave/Orange Money).
2. `src/api/billing.ts` appelle `POST /v1/billing/checkout` pour obtenir une
   URL de paiement + un `operation_id`.
3. `src/features/checkout/use-deep-link-payment-return.ts` ouvre cette URL :
   redirection pleine page sur web, `expo-web-browser.openAuthSessionAsync`
   sur natif (le mécanisme standard Expo pour un flux "sortir de l'app,
   revenir via deep link", identique dans sa forme à un paiement Wave/Orange
   Money par redirection).
4. Le fournisseur redirige vers `tarbiya://payment-callback?...` (schéma
   configuré dans `app.json`, construit via `expo-linking`) —
   `src/app/payment-callback.tsx` lit les paramètres et confirme le
   paiement via `GET /v1/billing/status/{operation_id}`.

**Écart backend documenté** : `app/api/v1/webhooks.py` (backend) ne fait
aujourd'hui que RECEVOIR les callbacks des providers — il n'existe pas
encore d'endpoint pour CRÉER une session de paiement ni pour interroger son
statut. `src/api/billing.ts` est câblé contre le contrat qu'il lui faut (le
prolongement REST naturel du registre `PAYMENT_ADAPTERS` déjà présent côté
backend) ; en attendant son implémentation, `EXPO_PUBLIC_ENABLE_MOCK_CHECKOUT=1`
fabrique une session factice côté client (jamais à activer en production)
pour pouvoir démontrer/tester tout le flux de Deep Link sans backend réel.

## Web / PWA

- `app.json` : `web.output: "static"` (bundler Metro, pas Webpack — c'est
  l'approche actuelle d'Expo Router pour le web).
- `src/app/+html.tsx` : personnalise le document HTML racine du build web
  (lien manifest, meta theme-color/apple-touch-icon, enregistrement du
  service worker) — invisible pour les builds natifs.
- `public/manifest.json` : nom, icônes (192/512, générées depuis
  `assets/images/icon.png`), `display: "standalone"`.
- `public/sw.js` : service worker MINIMAL (app shell + assets statiques en
  cache-first, navigation en network-first-avec-repli) — explicitement PAS
  une couche de données offline générale : toute requête vers l'API
  (n'importe quelle requête avec un header `Authorization`, ou non
  same-origin) passe directement au réseau, jamais mise en cache. Le
  backend n'a lui-même aucune brique de synchronisation offline
  aujourd'hui (`tarbiya/CLAUDE.md` §0 item 5) — ce service worker ne
  prétend pas combler ce vide, juste rendre le web installable et
  résilient à une coupure réseau ponctuelle sur la coquille de l'app.

## Limites de portée assumées

- Pas de "register-student"/"register-staff" en self-service (le backend
  les réserve à un guardian/admin déjà authentifié — voir
  `src/app/(auth)/register.tsx`).
- Pas de révocation de session ni de biométrie — juste JWT access+refresh,
  comme le backend.
- Éditeur de code minimal (voir plus haut), pas de coloration syntaxique.
- Écran de paiement câblé contre un contrat backend qui n'existe pas encore
  entièrement (voir plus haut) — mode mock explicite pour le développement.
- Tableau de bord `guardian` minimal (pas un des 3 rôles demandés).
