# Dys’Lecture — Version 1

Application web française pour lire des histoires à son rythme. Aucun compte de lecteur, serveur payant, framework ou commande d'installation nécessaire.

## Tester sur ton PC
1. Décompresse l'archive ZIP (clic droit → Extraire tout sous Windows).
2. Ouvre le dossier DysLecture puis double-clique sur index.html.
3. Choisis « Commencer », teste les réglages et la lecture audio.

L'ouverture directe permet de découvrir le lecteur, mais la sauvegarde locale peut varier selon le navigateur et le mode hors connexion/installable exige HTTPS ou localhost. Pour tester la PWA complète, publie-la sur GitHub Pages comme ci-dessous.

## Publier gratuitement sans installer de logiciel

1. Va sur https://github.com/ dans ton navigateur et connecte-toi (avec un compte autorisé à ton âge et en respectant les règles de ton compte).
2. Clique sur New repository, appelle-le dyslecture et choisis Public. Le code et les histoires seront publics : n'ajoute pas d'informations privées, de mots de passe ou de clés.
3. Crée le dépôt. Clique sur Add file → Upload files (ou « uploading an existing file » si le dépôt est vide).
4. Envoie **le contenu** du dossier DysLecture, pas le ZIP ni le dossier parent. index.html doit se trouver à la racine.
5. Clique sur Commit changes.
6. Ouvre Settings → Pages. Dans Build and deployment, choisis Deploy from a branch, puis main et / (root). Clique sur Save.
7. Attends que l'adresse HTTPS apparaisse dans Settings → Pages, par exemple https://TON-PSEUDO.github.io/dyslecture/.

Documentation officielle : https://docs.github.com/fr/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site

## Installer sur iPhone
Ouvre l'adresse publiée dans Safari → Partager → Sur l'écran d'accueil. Active « Ouvrir comme app web » si l'option apparaît, puis Ajouter. Aucun passage par l'App Store. Sur PC, ouvre le site dans Chrome ou Edge et utilise l'option d'installation si proposée.

## Modifier le contenu sans installer VS Code
Dans ton dépôt GitHub, clique sur le fichier livres.js, puis sur l'icône crayon (Edit this file). Modifie et valide avec Commit changes. Pour modifier l'apparence, ouvre style.css.

Pour ajouter un chapitre, dans livres.js, repère la liste chapitres et ajoute une virgule après le chapitre précédent, puis :
```js
{
  titre: "La maison abandonnée",
  texte: `Emma regarda son téléphone.

Elle appela Lucas.`
}
```
Garde une ligne vide entre chaque paragraphe. Ne mets pas de backticks (accents graves) dans le texte sans les échapper.

Pour ajouter une autre histoire, ajoute un objet dans LIVRES après une virgule :
```js
{
  id: "nouveau-roman",
  titre: "Mon nouveau roman",
  genre: "Mystère",
  resume: "Ton résumé ici.",
  chapitres: [
    { titre: "Chapitre 1", texte: `Ton premier paragraphe.

Ton deuxième paragraphe.` }
  ]
}
```
L'id doit être unique. Tu peux ajouter une image de couverture en important ton PNG puis en précisant couverture: "mon-image.png". Pour assurer sa disponibilité hors ligne, ajoute son nom à FILES dans sw.js et augmente la version du cache (par exemple dyslecture-v2). Augmente cette version à chaque mise à jour des fichiers.

## Rôle des fichiers

- index.html : structure et boutons.
- style.css : couleurs et mise en page, responsive.
- livres.js : histoires et chapitres (le premier chapitre est déjà inclus).
- script.js : affichage, réglages, progression locale et synthèse vocale.
- manifest.json : informations d’installation.
- sw.js : cache des fichiers pour la lecture hors connexion.
- icon-192.png, icon-512.png : icônes de l'application.
- cover-17.png : couverture originale de démonstration.

## Limites de cette première version

- Un seul chapitre disponible ; la bibliothèque peut accueillir plusieurs livres.
- Les voix et leur disponibilité hors connexion dépendent du navigateur et des réglages de l'appareil. La mise en pause reprend au début du paragraphe.
- Les préférences et la progression sont enregistrées dans le navigateur, sans synchronisation entre appareils. Effacer les données du site peut les supprimer.
- Le texte est configurable selon les préférences, sans prétendre qu'un réglage ou une police convient à toutes les personnes dyslexiques.
- Le mode hors connexion demande un premier chargement réussi sur HTTPS (ou localhost).
