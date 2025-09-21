# Tests Manuels - CompTeq CRM

## Prérequis

- Serveur de développement en cours d'exécution (`pnpm dev`)
- Base de données configurée et peuplée
- Comptes de test créés

## Comptes de Test

- **Admin**: `admin@compteq.com` / `admin123`
- **User**: `user@compteq.com` / `admin123`

## 1. Tests d'Authentification

### 1.1 Connexion
- [ ] Aller sur `http://localhost:3000/auth/signin`
- [ ] Saisir les identifiants admin
- [ ] Vérifier la redirection vers `/dashboard`
- [ ] Vérifier l'affichage du nom et du rôle dans l'en-tête

### 1.2 Déconnexion
- [ ] Cliquer sur "Déconnexion" dans l'en-tête
- [ ] Vérifier la redirection vers la page de connexion

## 2. Tests du Dashboard

### 2.1 Affichage des Statistiques
- [ ] Vérifier l'affichage des cartes de statistiques
- [ ] Vérifier les compteurs (Contacts, Leads, Campagnes, etc.)
- [ ] Vérifier les actions rapides

### 2.2 Navigation
- [ ] Tester tous les liens de navigation
- [ ] Vérifier la navigation active (surbrillance)

## 3. Tests des Contacts

### 3.1 Liste des Contacts
- [ ] Aller sur `/contacts`
- [ ] Vérifier l'affichage de la liste
- [ ] Vérifier les statistiques en haut
- [ ] Tester la recherche par nom/email

### 3.2 Création de Contact
- [ ] Cliquer sur "Nouveau Contact"
- [ ] Remplir le formulaire
- [ ] Vérifier la création
- [ ] Vérifier l'apparition dans la liste

## 4. Tests du Pipeline Kanban

### 4.1 Affichage du Kanban
- [ ] Aller sur `/leads`
- [ ] Vérifier l'affichage des 5 colonnes
- [ ] Vérifier les compteurs de leads
- [ ] Vérifier les indicateurs "En retard"

### 4.2 Drag & Drop
- [ ] Glisser un lead d'une colonne à une autre
- [ ] Vérifier la mise à jour immédiate
- [ ] Vérifier la persistance (rafraîchir la page)

## 5. Tests des Consentements

### 5.1 Liste des Consentements
- [ ] Aller sur `/consents`
- [ ] Vérifier l'affichage des consentements
- [ ] Vérifier les statistiques (Express, Implicite, Email)

### 5.2 Export CSV
- [ ] Cliquer sur "Exporter CSV"
- [ ] Vérifier le téléchargement du fichier
- [ ] Vérifier le contenu du fichier CSV

## 6. Tests des Campagnes

### 6.1 Liste des Campagnes
- [ ] Aller sur `/campaigns`
- [ ] Vérifier l'affichage des campagnes
- [ ] Vérifier les statistiques

### 6.2 Envoi de Campagne
- [ ] Créer une campagne avec statut "ready"
- [ ] Cliquer sur "Envoyer"
- [ ] Vérifier le changement de statut
- [ ] Vérifier les logs dans la console

## 7. Tests des Templates

### 7.1 Liste des Templates
- [ ] Aller sur `/templates`
- [ ] Vérifier l'affichage des templates
- [ ] Vérifier les variables disponibles

## 8. Tests des Préférences

### 8.1 Centre de Préférences
- [ ] Aller sur `/preferences`
- [ ] Vérifier l'affichage des informations
- [ ] Vérifier la liste des abonnements
- [ ] Vérifier l'historique des consentements

### 8.2 Gestion des Abonnements
- [ ] Cocher/décocher des abonnements
- [ ] Vérifier la mise à jour

## 9. Tests de Désabonnement

### 9.1 Page de Désabonnement
- [ ] Aller sur `/u/[token]` avec un token valide
- [ ] Vérifier l'affichage de la page
- [ ] Vérifier le traitement du désabonnement

### 9.2 Token Invalide
- [ ] Tester avec un token expiré
- [ ] Tester avec un token malformé
- [ ] Vérifier les messages d'erreur

## 10. Tests des Webhooks

### 10.1 Test de Webhook SES
```bash
curl -X POST http://localhost:3000/api/webhooks/ses \
  -H "Content-Type: application/json" \
  -d '{
    "Message": "{\"mail\":{\"messageId\":\"test-msg-id\"},\"eventType\":\"delivery\",\"timestamp\":\"2024-01-01T00:00:00Z\"}"
  }'
```
- [ ] Vérifier la réponse 200
- [ ] Vérifier les logs dans la console

### 10.2 Test de Bounce
```bash
curl -X POST http://localhost:3000/api/webhooks/ses \
  -H "Content-Type: application/json" \
  -d '{
    "Message": "{\"mail\":{\"messageId\":\"test-msg-id\"},\"eventType\":\"bounce\",\"timestamp\":\"2024-01-01T00:00:00Z\",\"bounce\":{\"bounceType\":\"Permanent\",\"bounceSubType\":\"Suppressed\",\"bouncedRecipients\":[{\"emailAddress\":\"test@example.com\",\"action\":\"failed\",\"status\":\"5.1.1\"}]}}"
  }'
```
- [ ] Vérifier la réponse 200
- [ ] Vérifier la mise à jour du statut

## 11. Tests de l'API

### 11.1 Endpoints Principaux
```bash
# Test des contacts
curl -X GET http://localhost:3000/api/contacts

# Test des leads
curl -X GET http://localhost:3000/api/leads

# Test des consentements
curl -X GET http://localhost:3000/api/consents
```

### 11.2 Test de l'IA
```bash
curl -X POST http://localhost:3000/api/ai/reply-draft \
  -H "Content-Type: application/json" \
  -d '{
    "threadId": "test-thread-id",
    "context": "Test context"
  }'
```

## 12. Tests de Sécurité

### 12.1 Accès Non Autorisé
- [ ] Tester l'accès aux pages sans authentification
- [ ] Vérifier les redirections vers la page de connexion

### 12.2 Contrôle d'Accès
- [ ] Se connecter avec un compte VIEWER
- [ ] Vérifier l'accès limité aux fonctionnalités

## 13. Tests de Performance

### 13.1 Temps de Chargement
- [ ] Mesurer le temps de chargement des pages principales
- [ ] Vérifier que les pages se chargent en moins de 2 secondes

### 13.2 Responsive Design
- [ ] Tester sur mobile (Chrome DevTools)
- [ ] Tester sur tablette
- [ ] Vérifier l'adaptation de l'interface

## 14. Tests de Conformité

### 14.1 CASL
- [ ] Vérifier l'enregistrement des consentements
- [ ] Vérifier le pied légal dans les emails
- [ ] Vérifier le désabonnement one-click

### 14.2 Loi 25
- [ ] Vérifier la transparence des traitements
- [ ] Vérifier les droits d'accès aux données
- [ ] Vérifier les exports de données

## 15. Tests de Regression

### 15.1 Navigation
- [ ] Tester toutes les pages dans l'ordre
- [ ] Vérifier qu'aucune erreur 404 n'apparaît

### 15.2 Fonctionnalités
- [ ] Tester toutes les fonctionnalités principales
- [ ] Vérifier qu'aucune régression n'a été introduite

## Notes de Test

### Données de Test
Le script de seed crée automatiquement :
- 2 utilisateurs (admin, user)
- 3 contacts avec consentements
- 3 leads dans différents stades
- 1 template et 1 campagne
- 1 inbox pour les threads

### Logs à Surveiller
- Console du navigateur pour les erreurs JS
- Logs serveur pour les erreurs API
- Logs Prisma pour les requêtes DB

### Points d'Attention
- Les tokens JWT ont une durée de vie d'1 an
- Les webhooks SES nécessitent une configuration AWS
- L'IA nécessite une configuration d'endpoint externe
- Les emails nécessitent une configuration SES valide

## Résultats Attendus

- ✅ Tous les tests passent
- ✅ Aucune erreur dans la console
- ✅ Interface responsive et fonctionnelle
- ✅ Conformité CASL/Loi 25 respectée
- ✅ Performance acceptable (< 2s de chargement)
