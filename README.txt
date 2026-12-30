NOTES — PWA

Installation
1. Décompresser l'archive dans un dossier de votre site web (GitHub Pages, Cloudflare Pages, serveur HTTPS). Ne pas ouvrir index.html directement depuis le disque pour utiliser le choix de dossier.
2. Ouvrir l'URL de index.html dans Chrome ou Edge.
3. Installer depuis le menu du navigateur ou le bouton « Installer » lorsqu'il apparaît.

Enregistrement
- « Choisir un dossier » puis sélectionner/créer Documents/notes.
- Ensuite « Enregistrer » écrit directement le fichier dans ce dossier, si le navigateur autorise l'accès.
- Sans accès au système de fichiers, la PWA déclenche un téléchargement classique. Le navigateur choisit alors son dossier de téléchargements.
- Le navigateur ne permet pas à une page web de créer silencieusement Documents/notes ni de garantir ce dossier comme destination par défaut.
- Le format .sw contient le texte de la note avec l'extension demandée. Le service worker de l'application est sw.js et utilise le cache nommé « brise-cache-v1 ».

Fonctions
- Édition de texte, sélection et raccourcis clavier habituels.
- Copier/coller via les boutons ou Ctrl+C/Ctrl+V.
- Ouverture de fichiers TXT, HTML, SW et JSON.
- Export TXT, HTML, SW et JSON.
- Brouillon automatique dans le stockage local du navigateur.
- Fonctionnement hors connexion après le premier chargement.

Sécurité / confidentialité
Les brouillons sont conservés dans le stockage local du navigateur. Les exports sont effectués à la demande. Aucun compte, serveur applicatif ou service tiers n'est utilisé.
\nDiagnostic du bouton « Choisir un dossier » : l'accès direct nécessite HTTPS/localhost et Chrome ou Edge récent sur ordinateur. Si l'API n'est pas disponible, l'application affiche un message et le bouton Enregistrer reste utilisable en téléchargement.\n