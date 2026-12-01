# Activation du formulaire de contact
Le site reste utilisable sans configuration : le bouton de brouillon ou la copie de la demande sont disponibles. Aucun message n'est déclaré envoyé en cas d'erreur.

## Azure / Microsoft 365
1. Créer une application Entra dédiée au formulaire, single tenant, avec un secret à durée limitée. Ne jamais le committer.
2. Dans Exchange Online, créer le service principal et attribuer **Application Mail.Send** via RBAC for Applications avec un périmètre limité à la boîte expéditrice dédiée. Ne pas attribuer en plus le droit Mail.Send global dans Entra. Vérifier l'accès avec Test-ServicePrincipalAuthorization. Documentation : https://learn.microsoft.com/exchange/permissions-exo/application-rbac
3. Créer un widget Cloudflare Turnstile (managed), limité aux domaines du site. Pour tester une préversion, autoriser explicitement son hostname. Documentation : https://developers.cloudflare.com/turnstile/
4. Dans Azure Static Web Apps > Environment variables / Configuration, configurer les valeurs suivantes dans l'environnement voulu :
   - CONTACT_TENANT_ID : ID du tenant
   - CONTACT_CLIENT_ID : ID de l'application
   - CONTACT_CLIENT_SECRET : valeur du secret (pas son ID)
   - CONTACT_SENDER : boîte Microsoft 365 autorisée (adresse UPN)
   - CONTACT_TURNSTILE_SITE_KEY : clé publique du widget
   - CONTACT_TURNSTILE_SECRET : clé privée du widget
   - CONTACT_ALLOWED_HOSTS : www.dsitconsulting.be,dsitconsulting.be (ajouter le hostname exact de préversion seulement si nécessaire)
5. Vérifier que la fonction /api/contact renvoie uniquement la clé publique en GET, et effectuer un vrai test envoi vers info@dsitconsulting.be. La réponse 202 signifie que Graph a accepté l'envoi, pas que la livraison est confirmée.
6. Tester une demande invalide, une vérification expirée, une panne de service et le brouillon de secours. Vérifier la préversion sur ordinateur et mobile avant fusion.
7. Valider la notice de confidentialité, notamment la durée de conservation des demandes, les prestataires et transferts éventuels. Le widget Cloudflare est chargé uniquement après une demande d'envoi direct. Les requêtes vers Microsoft Graph ne contiennent pas de secrets côté navigateur.
8. Surveiller les quotas/abus et configurer une limitation de débit durable si nécessaire. Faire tourner le secret avant expiration.

## SEO
Après publication, ajouter sitemap.xml à Google Search Console et demander l'indexation. Aucun classement n'est garanti.
