# Ball Game — Neon Arcade Edition

Refonte complète du prototype **Ball Game** en jeu d'arcade néon 2D (HTML5 Canvas, CSS3, JavaScript modulaire, Web Audio API), compatible **PC** et **Android (via Capacitor)**.

> Une copie de sauvegarde du projet original a été conservée dans `../ball game_backup_original`.

---

## Architecture du projet

```text
ball game/
├── index.html             # Structure HTML5, Canvas et écrans d'interface
├── css/
│   └── style.css          # Thème Neon Cyber Arcade, HUD, menus et transitions
├── js/
│   ├── storage.js         # Sauvegarde localStorage (record et paramètres)
│   ├── audio.js           # Synthétiseur Web Audio API hors ligne (SFX + musique)
│   ├── particles.js       # Système de particules (fond, traînée, passages, explosion)
│   ├── effects.js         # Secousse d'écran, ondes de choc, lignes de vitesse, flash
│   ├── physics.js         # Gravité, delta time encadré et collisions précises
│   ├── platforms.js       # Génération procédurale équitable et difficulté progressive
│   ├── player.js          # Boule néon, halo, ombre dynamique et pulsation
│   ├── controls.js        # Clavier PC (Flèches, A/D, Échap) et tactile Android
│   ├── ui.js              # Gestion des écrans (Menu, HUD, Pause, Game Over, Settings)
│   ├── game.js            # Boucle requestAnimationFrame, états, DPR et redimensionnement
│   └── main.js            # Point d'entrée
├── package.json           # Dépendances et scripts Capacitor
└── capacitor.config.json  # Configuration Android Capacitor
```

---

## Lancer la version PC

### Option 1 — Ouverture directe (hors ligne)
Double-cliquez simplement sur `index.html` pour l'ouvrir dans votre navigateur (Chrome, Edge, Firefox).

### Option 2 — Serveur local HTTP
Depuis ce dossier :
```powershell
python -m http.server 8765
```
Puis ouvrez `http://localhost:8765`.

### Commandes PC
- **Déplacement** : `Flèche Gauche` / `Flèche Droite` ou `A` / `D`
- **Pause / Reprise** : `Échap` ou bouton Pause en haut à droite

---

## Préparer et compiler la version Android (Capacitor + Android Studio)

**Prérequis sur la machine :**
- **Node.js** (avec `npm`) — *non détecté sur cette machine lors de la génération, à installer depuis [nodejs.org](https://nodejs.org/)*
- **Android Studio** et **Android SDK** (déjà présents sur cette machine)

### Étapes de génération de l'APK
1. Installez les dépendances Capacitor :
   ```powershell
   npm install
   ```
2. Générez le dossier `www/` et ajoutez la plateforme Android :
   ```powershell
   npm run cap:add
   ```
3. Synchronisez les fichiers web après toute modification :
   ```powershell
   npm run cap:sync
   ```
4. Ouvrez le projet dans Android Studio :
   ```powershell
   npm run cap:open
   ```
5. Dans Android Studio :
   - Attendez la synchronisation Gradle.
   - Menu **Build > Build Bundle(s) / APK(s) > Build APK(s)** pour générer l'APK installable.
   - Ou lancez directement sur un appareil/émulateur Android en orientation portrait.

### Commandes Android
- **Déplacement** : Glisser le doigt horizontalement sur l'écran (aucun scroll accidentel).
- **Pause automatique** : La partie se met en pause automatiquement lorsque l'application passe en arrière-plan.
