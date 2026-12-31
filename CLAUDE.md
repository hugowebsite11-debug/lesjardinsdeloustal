# Les Jardins de l'Oustal — contexte projet

Site vitrine + livrets d'accueil numériques pour des cottages de location à Narbonne.

## Infos générales
- Domaine live : **https://www.lesjardinsdeloustal.com** (le `.fr` ne fonctionne pas, ne pas l'utiliser)
- Dépôt Git : `https://github.com/hugowebsite11-debug/lesjardinsdeloustal.git` — un `git push` sur `main` déploie automatiquement le site en ligne
- Stack : HTML/CSS/JS vanilla, pas de framework, pas de build. `server.js` sert le dossier en local (`node server.js`, port 3000)
- Téléphone : 07 61 50 75 50 — Email : lesjardinsdeloustal@gmail.com
- Adresse : 21 Impasse Hélène Boucher, 11100 Narbonne
- 5 cottages : La Falaise, Le Chalet Zen, Sous les Pins 1, Sous les Pins 2, La Bois Flottée (chacun a sa page `*.html` sur le site principal)
- Réservation en ligne : moteur **MisterBooking** (`secure-direct-hotel-booking.com`, adresse et numéros des cottages dans `site-config.js` → `BOOKING`). Tous les boutons « Réserver » mènent à `reserver.html`, qui intègre le moteur en iframe (avec des boutons pour changer de cottage). Les boutons propres à un cottage ajoutent `?id_chambre_filtre=<numéro>` ; le formulaire de l'accueil transmet `date_deb` (JJ/MM/AAAA), `nb_nuit`, `nb_adulte`. SiteMinder (direct-book.com) n'est plus utilisé
- Galeries photo (5 pages cottages, accueil, page Domaine) : visionneuse plein écran commune `gallery.js` → `ljdoGallery.open(photos, index)` (photos = chemins ou `{ src, caption }`). Téléphone : glisser comme l'app Photos, glisser vers le bas pour fermer, double-tap = zoom, points en bas ; ordinateur : flèches + miniatures. Styles `.pv-*` dans `style.css`

## Site en 4 langues (FR / EN / ES / NL)
- Les pages françaises à la racine sont la **source**. `node i18n/build.js` génère `en/`, `es/`, `nl/` (même noms de fichiers) à partir de `i18n/en.json`, `es.json`, `nl.json` (« texte français » → traduction). Ne jamais modifier `en/ es/ nl/` à la main : ils sont écrasés
- **Après toute modification d'une page française, relancer `node i18n/build.js`** : les nouveaux textes sont ajoutés aux JSON avec une traduction vide `""` (affichés en français en attendant) ; `--list` les liste. Les traduire puis relancer
- `i18n/keep.json` : textes identiques dans toutes les langues (noms des cottages, adresse…)
- Le script insère aussi dans les pages françaises le sélecteur de langue (`<!--lang-switch-->`) et les balises hreflang (`<!--hreflang-->`)
- Dans les pages traduites, images/CSS/JS sont en chemins absolus (`/images/…`) et les liens entre pages restent relatifs (même dossier)
- Textes générés en JavaScript : traduits dans le fichier lui-même selon `<html lang>` (`script.js` → `SCRIPT_I18N`, `explore-map.js` → `UI` et `PLACES_I18N`, `promo-banner.js`, bandeau `text_en`… dans `site-config.js`)
- MisterBooking : langue du moteur via `BOOKING.langues` dans `site-config.js` (`anglais` / `espagnol` / `neerlandais`, valeurs à confirmer dans un vrai navigateur)
- Première visite (toutes pages, toutes langues) : fenêtre « Choisissez votre langue » avec drapeaux (`script.js`, styles `.lang-pop` dans `style.css`). Choix mémorisé dans `localStorage` (`ljdoLang`), la fenêtre ne revient plus ; clic à côté / Échap = garder la langue de la page. Pour la revoir en test : `?langue=1`

## Livret d'accueil numérique (`livret.html` + `livret.css` + `livret.js`)
Page **cachée** (non liée dans le menu, `noindex`), accessible uniquement via QR code / URL directe, format mobile uniquement même sur grand écran. PWA installable, fonctionne hors-ligne (`sw-livret.js`).

- Un seul template pour les 5 cottages, piloté par `?cottage=falaise|chalet-zen|sous-les-pins-1|sous-les-pins-2|bois-flottee`
- 5 onglets en bas : Mon séjour / Bonnes adresses / À découvrir / Services / Aide
- Liens (à mettre sur les QR codes, déjà générés dans `images/qr/`) :
  `https://www.lesjardinsdeloustal.com/livret.html?cottage=<slug>`
- Wifi : mot de passe `Ljdo-11100` (identique partout) ; réseau `Xiaomi_B3B2` pour La Bois Flottée, `Xiaomi_B2BC` pour les 4 autres (champ `wifi` dans `COTTAGES`)
- Départ tardif (jusqu'à 13h, 20€, demande WhatsApp) : **masqué pour l'instant** (`LATE_CHECKOUT_ACTIVE = false` dans `livret.js`). Réactivable : bouton actif seulement de 9h00 à 18h54 (heure de Paris), option validée uniquement après réponse des propriétaires
- Jacuzzi : bouton « Voir le mode d'emploi » qui ouvre une page plein écran générée par `livret-spa.js` (4 langues), selon le modèle de spa du cottage (champ `spa` dans `COTTAGES`) : `menu` = La Bois Flottée et Sous les Pins 2 (Aux, Menu, codes R/IR/RR, pas de voyant HEAT), `heat` = La Falaise (codes St/Ec/Sl, voyant HEAT), `noheat` = Sous les Pins 1 et Chalet Zen (codes St/Ec/Sl, sans voyant HEAT)
- Avis séjour ("un souci") : envoyé par email (formsubmit.co) + WhatsApp
- Programme fidélité **"Les amis de l'Oustal"** : notification + carte d'accueil + formulaire d'inscription, envoie en `POST`/`no-cors` vers un Google Apps Script déjà déployé par le client (URL et contrat de champs dans le code — `livret.js`, section "Les amis de l'Oustal"). Le Google Sheet et l'automatisation d'email (envoyé à 15h le jour du départ) sont gérés côté client, pas dans ce dépôt.
- Photos "À découvrir" (`images/decouvrir/<slug>/`) : sourcées légalement (Wikimedia Commons / Pexels), crédits dans `images/decouvrir/credits.json` — toujours vérifier la licence avant d'ajouter une nouvelle photo (pas d'images Google Images non libres de droits)

## Convention de travail
- Toujours tester en local (`node server.js`) avant de pousser en prod
- `git add` seulement les fichiers concernés (jamais `git add -A` sans vérifier `git status`)
- Ne jamais committer/pousser sans que ce soit explicitement demandé
