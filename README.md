# Broc'Nord AUTO — brocantes du Nord, mises à jour automatiquement chaque jour

Site perso, partageable par lien, qui affiche les brocantes / vide-greniers / puces
dans un rayon de 30 km autour de Lille et Dunkerque, avec un bouton "ce week-end".
Les données se rafraîchissent TOUTES SEULES une fois par jour. Tu n'as rien à faire
après la mise en route.
Données : DATAtourisme (data.gouv.fr) — Licence Ouverte / Open Licence.

====================================================================
COMMENT LE FAIRE FONCTIONNER (3 étapes, ~10 minutes, une seule fois)
====================================================================

ÉTAPE 1 — Mettre le site en ligne
---------------------------------
1. Crée un compte gratuit sur https://vercel.com
2. Le plus simple sans terminal :
   - Crée un dépôt sur https://github.com et dépose-y le contenu de ce dossier
     (bouton "Add file" > "Upload files", glisse tous les fichiers).
   - Sur vercel.com : "Add New… > Project" > importe ce dépôt > "Deploy".
   - Vercel te donne une URL du type https://brocnord.vercel.app -> c'est le lien
     à partager à tes amis.
   (Variante terminal : `npm i -g vercel` puis `vercel` puis `vercel --prod`.)

ÉTAPE 2 — Brancher la source de données officielle
--------------------------------------------------
1. Ouvre cette page :
   https://www.data.gouv.fr/datasets/donnees-touristiques-de-la-base-datatourisme
2. Trouve la ressource CSV des ÉVÉNEMENTS (intitulée "événements" / "FMA",
   périmètre France). Fais clic droit sur son bouton de téléchargement >
   "Copier l'adresse du lien". (C'est une URL qui commence par
   https://www.data.gouv.fr/fr/datasets/r/… )
3. Sur vercel.com, ouvre ton projet > "Settings" > "Environment Variables" >
   ajoute :
        Nom    : DATATOURISME_CSV_URL
        Valeur : (colle l'URL copiée)
   puis "Save".
4. Onglet "Deployments" > bouton "Redeploy" pour prendre en compte la variable.

ÉTAPE 3 — Activer le stockage qui retient les données (gratuit)
---------------------------------------------------------------
1. Sur vercel.com, projet > onglet "Storage" > "Create" > choisis "KV"
   (Upstash Redis) > "Create" > "Connect to Project".
   Vercel ajoute tout seul les variables nécessaires. C'est gratuit.
2. Onglet "Deployments" > "Redeploy".

C'EST FINI. Le site est en ligne, partageable, et se met à jour chaque matin.

--------------------------------------------------------------------
Vérifier / forcer une actualisation tout de suite (optionnel)
--------------------------------------------------------------------
Ouvre dans ton navigateur :  https://TON-URL.vercel.app/api/refresh
Tu dois voir quelque chose comme {"ok":true,"refreshed":42,...}.
Recharge ensuite le site : le bandeau passe en "🟢 Données actualisées le …".

--------------------------------------------------------------------
Compte admin
--------------------------------------------------------------------
- e-mail : admin@brocnord.fr
- mot de passe : BrocNord2026!
(à modifier dans public/index.html : constantes ADMIN_EMAIL / ADMIN_PASS)

--------------------------------------------------------------------
Bon à savoir
--------------------------------------------------------------------
- Tant que l'étape 2 n'est pas faite, le site affiche un petit jeu de démarrage
  (bandeau jaune) pour que tu voies qu'il fonctionne. Une fois branché, le
  bandeau passe au vert avec la date de dernière mise à jour.
- L'actualisation tourne automatiquement chaque jour à 8h00 (réglable dans
  vercel.json, ligne "schedule": "0 8 * * *").
- L'inscription/connexion est gérée dans le navigateur (localStorage) : simple
  et suffisant pour un usage entre amis.

Structure :
- public/index.html      interface (auth, filtres, design, bouton week-end, bandeau état)
- api/brocantes.js       sert les données à l'interface
- api/refresh.js         tâche quotidienne automatique (télécharge + filtre + stocke)
- vercel.json            planifie l'actualisation quotidienne
- data/brocantes-nord.json  jeu de démarrage (secours)
