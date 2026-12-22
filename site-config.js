/* ─────────────────────────────────────────
   Configuration du site — à modifier ici uniquement
   ───────────────────────────────────────── */

// Liens de paiement Stripe des bons cadeaux (page bons-cadeaux.html).
// Remplacez chaque valeur par le lien de paiement Stripe (https://buy.stripe.com/...).
// Tant qu'un lien ne commence pas par « https:// », le bouton affiche « Bientôt disponible ».
window.GIFT_LINKS = {
  nuit: 'LIEN_STRIPE_150',     // « Une nuit sous les pins » – 150 €
  weekend: 'LIEN_STRIPE_300',  // « Un week-end à deux » – 300 €
  libre: 'LIEN_STRIPE_LIBRE',  // « Montant libre » – à partir de 50 €
};

// Bandeau saisonnier en haut de toutes les pages.
// Il s'affiche automatiquement entre `start` et `end` (format « MM-JJ », date du navigateur du visiteur),
// et peut être fermé (il reste fermé pendant la session).
// Pour la Saint-Valentin ou la fête des mères : changez `id`, `text`, `link` et les dates.
// Astuce test : ajoutez « ?bandeau=1 » à l'adresse d'une page pour l'afficher hors période.
window.SEASONAL_BANNER = {
  enabled: false,                                    // true = bandeau affiché (désactivé pour l'instant)
  id: 'noel',                                         // changer l'id pour qu'une nouvelle campagne réapparaisse
  start: '11-15',                                     // du 15 novembre…
  end: '12-31',                                       // …au 31 décembre (inclus)
  // Texte en français ; ajoutez text_en / text_es / text_nl (et linkText_…) pour les pages traduites
  text: '🎄 Offrez un séjour sous les pins pour Noël',
  linkText: 'Bons cadeaux',
  text_en: '🎄 Give a stay under the pines for Christmas',
  linkText_en: 'Gift vouchers',
  text_es: '🎄 Regala una estancia bajo los pinos por Navidad',
  linkText_es: 'Tarjetas regalo',
  text_nl: '🎄 Geef een verblijf onder de pijnbomen cadeau voor kerst',
  linkText_nl: 'Cadeaubonnen',
  link: 'bons-cadeaux.html',
};

// Moteur de réservation MisterBooking (formulaire de réservation de la page d'accueil).
// Les liens « Réserver » des pages contiennent aussi cette adresse.
// Numéros des cottages chez MisterBooking (id_chambre_filtre) pour ouvrir directement le bon cottage.
window.BOOKING = {
  url: 'https://www.secure-direct-hotel-booking.com/module_booking_engine/index.php?id_etab=6e5744c148fad56c3e26afd726b85c79&langue=francais',
  // Langue du moteur sur les pages traduites (remplace « langue=francais » dans l'adresse ci-dessus)
  langues: { en: 'anglais', es: 'espagnol', nl: 'neerlandais' },
  rooms: {
    'Sous les pins 1': 49458,
    'Sous les pins 2': 51315,
    'Le Chalet Zen': 49457,
    'La Falaise': 49455,
    'La Bois Flottée': 49456,
  },
};

// Pages traduites : moteur de réservation dans la langue de la page
(function () {
  var B = window.BOOKING, l = (document.documentElement.lang || 'fr').slice(0, 2);
  if (B.langues && B.langues[l]) B.url = B.url.replace('langue=francais', 'langue=' + B.langues[l]);
})();
