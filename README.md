# Fahs Anjra Care Companion

Tu es un architecte logiciel senior, designer UI/UX moderne et développeur full-stack spécialisé dans les applications web légères, fiables et ultra-intuitives pour des structures non techniques.

### Contexte du projet
Je souhaite créer une application web de gestion quotidienne pour un établissement : **Centre d'Accueil des Personnes Âgées à Fahs-Anjra (région de Tanger)**.
- **Taille de la structure :** petite capacité d'accueil (résidence, restauration, accompagnement quotidien) et environ une dizaine d'employés (ménage, cuisine, aide aux personnes âgées).
- **Situation actuelle :** tout est géré sur papier. L'objectif est de digitaliser simplement sans alourdir le travail administratif.
- **Contrainte majeure de coût (100 % GRATUIT) :** hébergement, authentification et base de données strictement sur **Firebase Plan Spark (gratuit, sans carte bancaire)**. Utiliser **uniquement Cloud Firestore (données texte/dates) + Firebase Auth + Firebase Hosting**, sans Firebase Storage ni Cloud Functions payantes. Optimiser les requêtes (chargement ciblé par date/collection, pas de listeners excessifs) pour rester très largement sous les quotas gratuits quotidiens.
- **Édition manuelle universelle :** tous les champs (dates, heures, destinations, motifs, statuts, notes) doivent pouvoir être créés, corrigés ou complétés **manuellement** à tout moment sans blocages rigides.

---

### Design & Expérience Utilisateur (UI/UX Moderne inspiré Gemini / ChatGPT)
L'interface doit être **en français**, ultra-moderne (esthétique SaaS / Web 3.0 épurée, style **Gemini / ChatGPT / Linear**) avec une **optimisation maximale de l'espace** :
- **Navigation latérale (Sidebar) rétractable :** barre latérale gauche fluide (pliable/dépliable sur desktop, tiroir mobile sur tablette/smartphone) regroupant les modules principaux, le nom du centre (*Fahs-Anjra*), un sélecteur rapide de thème (Clair / Sombre) et le bouton de déconnexion.
- **Densité et ergonomie :** mise en page en grille moderne (Bento grid), cartes aux bords arrondis subtils, ombres douces, typographie lisible, badges de statut colorés et explicites (`Présent`, `En sortie`, `En congé`, `Médecin`, etc.), zéro espace perdu et formulaires en modales ou panneaux latéraux (drawers) rapides.

---

### Spécifications fonctionnelles détaillées

#### 1. Tableau de bord quotidien & Calendrier ("Vue Journalière du Centre")
Écran principal offrant une vision complète de la journée sélectionnée :
- **Sélecteur de date & Calendrier interactif :** par défaut sur **Aujourd'hui**, avec possibilité de cliquer sur **n'importe quel jour du calendrier** (passé, présent ou futur) ainsi que des boutons rapides *"Hier"*, *"Aujourd'hui"*, *"Demain"*.
- **Indicateurs clés (KPIs) du jour sélectionné :**
  - Résidents présents au centre vs résidents en sortie.
  - Employés présents vs absents / en congé / en maladie / remplacés.
  - Nombre de rendez-vous programmés ce jour-là.
- **Deux colonnes / vues distinctes synchronisées avec la date du calendrier :**
  1. **Mouvements des Résidents du jour sélectionné :** liste claire de toutes les entrées et sorties (balades, visites médicales, famille, voyages, retours) avec heure, destination et statut (sorti / rentré).
  2. **Mouvements & Présences du Personnel du jour sélectionné :** arrivées/départs du personnel, absences, congés, arrêts maladie et remplaçants affectés ce jour-là.
- **Actions rapides en 1 clic :** boutons *"Enregistrer une sortie/entrée résident"*, *"Noter un mouvement personnel"*, *"Ajouter un RDV"*.

#### 2. Gestion des Résidents & Entrées / Sorties (Arrivée, Départ et Quotidien)
Les résidents sont libres de sortir du centre ; le suivi doit être simple et complet :
- **Fiche résident :** nom, prénom, date de naissance / âge approximatif, chambre, date d'admission (arrivée initiale au centre), date de départ définitif (si applicable), statut actuel (`Présent`, `En sortie quotidienne`, `En séjour familial / voyage`, `Hospitalisé`, `Parti`), régime alimentaire / allergies / notes importantes, et **contacts d'urgence / famille** (nom, lien, téléphone).
- **Journal complet des Entrées et Sorties des résidents :**
  - **Types de mouvements :**
    1. *Sortie / Entrée quotidienne* : balade dans la commune, visite médecin, hôpital, visite familiale, voyage, courses/démarche, retour au centre.
    2. *Admission initiale* (installation au centre) et *Départ définitif*.
  - **Champs obligatoires et modifiables manuellement :**
    - Résident concerné.
    - Type de mouvement (`Sortie`, `Retour / Entrée`, `Admission`, `Départ définitif`).
    - **Date de sortie** et **heure de sortie**.
    - **Date de retour** (prévue ou effective) et **heure de retour** (modifiable une fois que le résident rentre).
    - **Destination** (champ texte libre + suggestions rapides : *Balade commune Fahs-Anjra*, *Médecin*, *Hôpital Tanger*, *Visite familiale*, *Voyage*).
    - Accompagnant / Personne de contact et observations libres.
  - **Action rapide "Marquer comme rentré" :** sur une sortie en cours, un bouton en 1 clic permet d'enregistrer l'heure et la date de retour (tout en restant modifiable manuellement).

#### 3. Gestion du Personnel, Présences, Congés et Remplacements
- **Fiche employé :** nom, prénom, poste (`Ménage`, `Cuisine`, `Aide aux personnes âgées`, `Administration / Autre` — modifiable), téléphone, date d'embauche/arrivée, date de départ, statut (`Actif`, `En congé`, `En arrêt maladie`, `Absent`, `Ancien employé`).
- **Suivi quotidien & Absences :**
  - Pointage manuel des heures d'arrivée et de départ du personnel.
  - Déclaration de congé ou d'arrêt maladie (date début, date fin, motif, statut `Prévu`, `En cours`, `Terminé`).
  - **Gestion des remplacements :** possibilité d'assigner un remplaçant (un autre employé du centre ou un remplaçant externe saisi manuellement) sur la période d'absence, avec notes.

#### 4. Gestion des Rendez-vous programmés des Résidents
- **Catégories :** `Médecin`, `Hôpital`, `Voyage / Visite familiale`, `Démarche administrative / Autre`.
- **Champs :** résident, date, heure, lieu / destination, accompagnant prévu, moyen de transport, statut (`Programmé`, `Confirmé`, `Effectué`, `Reporté`, `Annulé`), notes / compte-rendu après RDV.
- Synchronisation visuelle avec le calendrier du tableau de bord.

#### 5. Outils complémentaires pour l'administration
- **Cahier de transmissions (Main courante) :** notes quotidiennes rapides liées à la date du calendrier (ex. consignes cuisine, appels des familles, rappels administratifs).
- **Impression propre & Export CSV :** boutons pour imprimer la feuille de journée (CSS `@media print` optimisé) ou exporter les tableaux en CSV/Excel.

---

### Spécifications techniques & Architecture

1. **Stack technique :**
   - **React + Vite + TypeScript** (ou JavaScript propre) + **Tailwind CSS** + **Lucide React** (pour des icônes modernes et fines).
   - **Firebase v10+ (Modular SDK)** : `firebase/auth` (Email/Mot de passe) et `firebase/firestore`.
   - Configuration via variables d'environnement (`VITE_FIREBASE_...`) avec un fichier `.env.example` prêt à l'emploi.

2. **Modèle de données Firestore :**
   - `residents` : `{ firstName, lastName, birthDate, room, admissionDate, departureDate, status, dietaryNotes, contacts: [{ name, relation, phone }], updatedAt }`
   - `resident_movements` : `{ residentId, residentName, movementType, exitDate, exitTime, returnDate, returnTime, destination, companion, notes, isReturned }`
   - `staff` : `{ firstName, lastName, role, phone, hireDate, endDate, status, notes }`
   - `staff_records` : `{ staffId, staffName, recordType ('presence' | 'conge' | 'maladie' | 'absence'), startDate, endDate, arrivalTime, departureTime, replacementName, status, notes }`
   - `appointments` : `{ residentId, residentName, category, date, time, location, companion, transport, status, notes }`
   - `daily_notes` : `{ date, content, category, author }`

3. **Livrables attendus dans ta réponse :**
   - **Étape 1 :** Présente brièvement l'architecture, l'arborescence des fichiers et les règles de sécurité Firestore (`firestore.rules`) pour protéger les données.
   - **Étape 2 :** Génère l'intégralité du code fonctionnel, propre, sans erreur de compilation ni dépendance manquante, incluant un bouton **"Charger des données de démonstration (Fahs-Anjra)"** pour tester immédiatement l'interface.
   - **Étape 3 :** Donne les commandes exactes pour lancer en local et déployer gratuitement sur Firebase Hosting.

This project was built with [Lovable](https://lovable.dev).

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/bcd76f72-7525-5961-b479-30faa98215c6).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
