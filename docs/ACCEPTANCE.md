# Tests d'Acceptation - CompTeq CRM

## Environnement de Test

- **URL Base**: `http://localhost:3000`
- **Comptes de Test**:
  - Admin: `admin@compteq.com` / `admin123`
  - User: `user@compteq.com` / `admin123`

## Cas de Test

### 1. Authentification et Autorisation

#### 1.1 Connexion Utilisateur
- [ ] Aller sur `/auth/signin`
- [ ] Saisir les identifiants d'un compte valide
- [ ] Vérifier la redirection vers `/dashboard`
- [ ] Vérifier l'affichage du nom d'utilisateur et du rôle dans l'en-tête

#### 1.2 Contrôle d'Accès
- [ ] Se connecter avec un compte `VIEWER`
- [ ] Vérifier l'accès limité aux pages (lecture seule)
- [ ] Se connecter avec un compte `ADMIN`
- [ ] Vérifier l'accès complet à toutes les fonctionnalités

### 2. Gestion des Contacts

#### 2.1 Liste des Contacts
- [ ] Aller sur `/contacts`
- [ ] Vérifier l'affichage de la liste des contacts
- [ ] Vérifier les statistiques (Total, Avec Consentement, Abonnés, Français)
- [ ] Tester la recherche par nom, email ou organisation

#### 2.2 Création de Contact
- [ ] Cliquer sur "Nouveau Contact"
- [ ] Remplir le formulaire avec des données valides
- [ ] Vérifier la création du contact
- [ ] Vérifier l'apparition dans la liste

### 3. Pipeline Kanban (Leads)

#### 3.1 Affichage du Kanban
- [ ] Aller sur `/leads`
- [ ] Vérifier l'affichage des 5 colonnes (Prospect, Qualifié, Proposition, Gagné, Perdu)
- [ ] Vérifier les compteurs de leads par colonne
- [ ] Vérifier l'indicateur "En retard" pour les actions overdue

#### 3.2 Drag & Drop
- [ ] Glisser un lead d'une colonne à une autre
- [ ] Vérifier la mise à jour immédiate de l'interface
- [ ] Vérifier la mise à jour en base de données (via logs console)
- [ ] Tester le drag vers une colonne vide

### 4. Gestion des Consentements

#### 4.1 Création de Consentement
- [ ] Créer un contact avec `mode=EXPRESS`
- [ ] Vérifier l'enregistrement du consentement
- [ ] Aller sur `/consents`
- [ ] Vérifier l'affichage du consentement avec la preuve JSON

#### 4.2 Preuve de Consentement
- [ ] Vérifier les champs enregistrés:
  - [ ] IP address
  - [ ] User Agent
  - [ ] URL du formulaire
  - [ ] Texte de la case à cocher
  - [ ] Date et heure d'obtention

### 5. Campagnes Email

#### 5.1 Envoi de Campagne
- [ ] Aller sur `/campaigns`
- [ ] Créer une campagne avec statut "ready"
- [ ] Cliquer sur "Envoyer"
- [ ] Vérifier la création des messages avec statut `QUEUED`
- [ ] Vérifier le passage au statut `SENT`
- [ ] Vérifier l'envoi via SES (logs console)

#### 5.2 Pied Légal Email
- [ ] Vérifier la présence du pied légal dans l'email
- [ ] Vérifier l'identification de l'expéditeur
- [ ] Vérifier le lien de désabonnement one-click

### 6. Webhooks SES

#### 6.1 Test de Webhook
```bash
curl -X POST http://localhost:3000/api/webhooks/ses \
  -H "Content-Type: application/json" \
  -d '{
    "Message": "{\"mail\":{\"messageId\":\"test-msg-id\"},\"eventType\":\"bounce\",\"timestamp\":\"2024-01-01T00:00:00Z\",\"bounce\":{\"bounceType\":\"Permanent\",\"bounceSubType\":\"Suppressed\",\"bouncedRecipients\":[{\"emailAddress\":\"test@example.com\",\"action\":\"failed\",\"status\":\"5.1.1\"}]}}"
  }'
```

- [ ] Vérifier la création de l'événement `bounce`
- [ ] Vérifier la mise à jour du statut du message à `BOUNCE`
- [ ] Vérifier la mise à jour de l'abonnement à `SUPPRESSED`

#### 6.2 Types d'Événements
- [ ] Tester `delivery` → statut `DELIVERED`
- [ ] Tester `open` → statut `OPEN`
- [ ] Tester `click` → statut `CLICK`
- [ ] Tester `complaint` → statut `COMPLAINT` + `SUPPRESSED`

### 7. Désabonnement One-Click

#### 7.1 Génération de Token
- [ ] Vérifier la génération de token JWT pour chaque abonnement
- [ ] Vérifier l'inclusion du token dans l'URL de désabonnement

#### 7.2 Page de Désabonnement
- [ ] Aller sur `/u/[token]` avec un token valide
- [ ] Vérifier l'affichage de la page de désabonnement
- [ ] Vérifier le traitement du désabonnement
- [ ] Vérifier la mise à jour du statut à `UNSUBSCRIBED`

#### 7.3 Token Invalide
- [ ] Tester avec un token expiré
- [ ] Tester avec un token malformé
- [ ] Vérifier l'affichage du message d'erreur approprié

### 8. Centre de Préférences

#### 8.1 Accès Public
- [ ] Aller sur `/preferences`
- [ ] Vérifier l'affichage des informations de contact
- [ ] Vérifier la liste des abonnements
- [ ] Vérifier l'historique des consentements

#### 8.2 Gestion des Abonnements
- [ ] Cocher/décocher des abonnements
- [ ] Vérifier la mise à jour en temps réel
- [ ] Vérifier la persistance des changements

### 9. Proxy IA

#### 9.1 Génération de Brouillon
```bash
curl -X POST http://localhost:3000/api/ai/reply-draft \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer [session-token]" \
  -d '{
    "threadId": "test-thread-id",
    "context": "Contexte additionnel pour la réponse"
  }'
```

- [ ] Vérifier la génération du brouillon
- [ ] Vérifier l'enregistrement du `llmState="draft"`
- [ ] Vérifier l'enregistrement du `llmReport`
- [ ] Vérifier l'affichage du bouton "Approuver & Envoyer"

#### 9.2 Fallback IA
- [ ] Tester sans configuration `AI_ENDPOINT_URL`
- [ ] Vérifier la génération d'un brouillon de fallback
- [ ] Vérifier les suggestions dans le rapport

### 10. Exports CSV

#### 10.1 Export Consentements
```bash
curl -X GET "http://localhost:3000/api/exports/consents?format=csv" \
  -H "Authorization: Bearer [admin-token]"
```

- [ ] Vérifier le téléchargement du fichier CSV
- [ ] Vérifier les colonnes exportées
- [ ] Vérifier les données de consentement

#### 10.2 Export Désabonnements
```bash
curl -X GET "http://localhost:3000/api/exports/unsubscribes?format=csv" \
  -H "Authorization: Bearer [admin-token]"
```

- [ ] Vérifier le téléchargement du fichier CSV
- [ ] Vérifier les colonnes exportées
- [ ] Vérifier les données de désabonnement

### 11. Conformité CASL/Loi 25

#### 11.1 Enregistrement des Consentements
- [ ] Vérifier l'enregistrement de tous les éléments requis par CASL
- [ ] Vérifier les preuves de consentement
- [ ] Vérifier les dates d'obtention et d'expiration

#### 11.2 Droit de Désabonnement
- [ ] Vérifier la facilité du désabonnement
- [ ] Vérifier l'efficacité immédiate
- [ ] Vérifier l'absence de frais

#### 11.3 Exports de Données
- [ ] Vérifier l'accès aux données personnelles
- [ ] Vérifier la portabilité des données
- [ ] Vérifier la transparence des traitements

### 12. Performance et Sécurité

#### 12.1 Rate Limiting
- [ ] Tester les limites sur `/api/webhooks/*`
- [ ] Tester les limites sur `/api/campaigns/*`
- [ ] Vérifier les réponses 429 en cas de dépassement

#### 12.2 Validation des Données
- [ ] Tester avec des données invalides
- [ ] Vérifier les messages d'erreur Zod
- [ ] Vérifier la sécurité des entrées

#### 12.3 RBAC
- [ ] Vérifier les permissions par rôle
- [ ] Tester l'accès non autorisé
- [ ] Vérifier la protection des routes sensibles

## Critères d'Acceptation

### Obligatoires
- [ ] Tous les cas de test ci-dessus passent
- [ ] Aucune donnée sensible n'est exposée dans les logs
- [ ] Les emails incluent le pied légal requis
- [ ] Les consentements sont correctement enregistrés
- [ ] Le désabonnement fonctionne immédiatement

### Optionnels
- [ ] Interface responsive sur mobile
- [ ] Temps de réponse < 2s pour les pages principales
- [ ] Gestion gracieuse des erreurs
- [ ] Messages d'erreur en français

## Notes de Test

### Données de Test
Le script de seed crée automatiquement:
- 2 utilisateurs (admin, user)
- 3 contacts avec consentements
- 3 leads dans différents stades
- 1 template et 1 campagne
- 1 inbox pour les threads

### Logs à Surveiller
- Console du navigateur pour les erreurs JS
- Logs serveur pour les erreurs API
- Logs SES pour l'envoi d'emails
- Logs Prisma pour les requêtes DB

### Points d'Attention
- Les tokens JWT ont une durée de vie d'1 an
- Les webhooks SES nécessitent une configuration AWS
- L'IA nécessite une configuration d'endpoint externe
- Les emails nécessitent une configuration SES valide
