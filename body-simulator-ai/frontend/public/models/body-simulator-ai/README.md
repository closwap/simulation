# Body Simulator AI

Simulateur interactif du corps humain piloté en langage naturel.
On écrit une phrase — « Donne-lui 39,5 °C de fièvre pendant 6 heures » — et le
corps 3D, les constantes et la chronologie réagissent.

> **Prototype pédagogique et expérimental.** Les règles physiologiques sont des
> heuristiques volontairement simplifiées. Rien ici n'est une prédiction
> médicale, un diagnostic ou un conseil de santé.

---

## Sommaire

1. [Ce que fait l'application](#1-ce-que-fait-lapplication)
2. [Installation et lancement](#2-installation-et-lancement)
3. [Où placer le fichier `.glb`](#3-où-placer-le-fichier-glb)
4. [Connecter une API LLM](#4-connecter-une-api-llm)
5. [Architecture](#5-architecture)
6. [Mettre le projet sur GitHub](#6-mettre-le-projet-sur-github)
7. [Déploiement](#7-déploiement)

---

## 1. Ce que fait l'application

* avatar 3D chargé dynamiquement, orbite / zoom / déplacement / recentrage,
  rotation automatique légère au repos ;
* moteur de simulation déterministe, indépendant de React et de l'IA ;
* huit constantes affichées en temps réel avec leur plage de repos ;
* chronologie scrubbable : chaque instant de la simulation est recalculable ;
* journal des actions et bouton **Reset body** ;
* champ de commande en langage naturel + huit scénarios cliquables ;
* **mode DEMO complet sans aucune clé API**, et même sans backend.

Le tracé cardiaque sous le corps n'est pas décoratif : sa cadence est la
fréquence cardiaque simulée, sa couleur l'écart de cette valeur au repos, son
amplitude le niveau d'énergie. C'est le même code couleur partout dans
l'interface — bleu en dessous, turquoise au repos, ambre puis rouge au-delà.

---

## 2. Installation et lancement

Prérequis : **Node.js ≥ 18** et **Python ≥ 3.10**.

### Frontend

```bash
cd frontend
npm install
cp .env.example .env
npm run dev
```

→ <http://localhost:5173>

L'application est utilisable telle quelle : sans backend, les instructions sont
interprétées dans le navigateur par le parseur local (mode DEMO).
Pour forcer ce mode, laissez `VITE_API_URL` vide dans `.env`.

### Backend

```bash
cd backend
python -m venv .venv
source .venv/bin/activate        # Windows : .venv\Scripts\activate
pip install -r requirements.txt
cp .env.example .env
uvicorn app.main:app --reload
```

→ API sur <http://localhost:8000>, documentation interactive sur `/docs`.

Sans clé API, le backend démarre en mode `demo` : il utilise son propre parseur
déterministe. L'application est donc entièrement testable avant tout appel à un
modèle.

Vérification rapide :

```bash
curl -X POST http://localhost:8000/api/simulate \
  -H "Content-Type: application/json" \
  -d '{"instruction":"Donne-lui 39,5°C de fièvre pendant 6 heures"}'
```

### Scripts disponibles

| Commande | Effet |
| --- | --- |
| `npm run dev` | serveur de développement Vite |
| `npm run build` | build de production dans `frontend/dist` |
| `npm run preview` | sert le build localement |
| `npm run typecheck` | vérification TypeScript seule |

---

## 3. Où placer le fichier `.glb`

Déposez votre fichier ici, sous ce nom exact :

```
frontend/public/models/human.glb
```

C'est tout : rechargez la page, le modèle remplace le mannequin de substitution.
Aucune ligne de code à modifier.

**Ce que fait l'application avec votre fichier**

* elle vérifie d'abord sa présence (requête `HEAD`) et n'appelle le chargeur que
  s'il existe — un dossier vide n'a donc jamais provoqué d'erreur ;
* pendant le chargement, elle affiche « Loading human model… » avec la
  progression réelle ;
* elle mesure le modèle, le recentre et le met à l'échelle à 1,75 m, quelles que
  soient les unités et l'origine du fichier ;
* elle clone les matériaux pour pouvoir les teinter selon l'état simulé sans
  altérer le fichier source ;
* si le fichier est corrompu, une frontière d'erreur bascule sur le placeholder
  et le reste de l'application continue de tourner.

**Utiliser un autre fichier** — par exemple `human_anatomy.glb` : changez une
variable, pas du code.

```env
# frontend/.env
VITE_MODEL_URL=/models/human_anatomy.glb
```

**Conseils de préparation du modèle** : format `.glb` (binaire, autonome),
textures ≤ 2048 px, idéalement < 15 Mo, orienté debout, axe Y vers le haut.
`gltf-transform optimize entrée.glb sortie.glb` réduit souvent le poids de
moitié.

**Couches anatomiques** — le sélecteur *Extérieur / Muscles / Organes /
Systèmes* est déjà câblé ; seule la couche extérieure est implémentée. Pour en
activer une : ajoutez le fichier correspondant, mappez la couche vers son URL
dans `BodyStage.tsx`, et montez le `HumanModel` correspondant. Le moteur de
simulation n'est pas concerné.

---

## 4. Connecter une API LLM

La clé ne quitte jamais le serveur. Le frontend n'envoie qu'une phrase et reçoit
une action structurée : il n'a aucune connaissance du fournisseur.

**Étape 1** — renseignez `backend/.env` :

```env
# Claude
LLM_PROVIDER=anthropic
ANTHROPIC_API_KEY=sk-ant-...
ANTHROPIC_MODEL=claude-sonnet-4-5
```

```env
# ou OpenAI, ou toute API compatible (LM Studio, Ollama, Groq, vLLM…)
LLM_PROVIDER=openai
OPENAI_API_KEY=sk-...
OPENAI_MODEL=gpt-4o-mini
OPENAI_BASE_URL=https://api.openai.com/v1
```

**Étape 2** — pointez le frontend vers le backend :

```env
# frontend/.env
VITE_API_URL=http://localhost:8000
```

**Étape 3** — redémarrez les deux serveurs. Le badge en haut à droite passe à
« Online — IA ».

**Ajouter un autre fournisseur** : écrivez une classe qui implémente
`interpret()` dans `backend/app/services/llm.py`, ajoutez une ligne dans
`build_provider()`. Aucun autre fichier ne change.

### Ce que le modèle a le droit de renvoyer

Uniquement ceci :

```json
{
  "action": "FEVER",
  "parameters": { "temperature": 39.5 },
  "durationHours": 6,
  "explanation": "Simulation d'un état fébrile…"
}
```

Le nom d'action doit appartenir à une liste fermée, chaque paramètre inconnu est
supprimé, chaque valeur est ramenée dans sa plage (`temperature` 30–45 °C,
`heartRate` 20–250 bpm, `respiratoryRate` 4–80 /min…), et les limites sont
publiées sur `GET /api/limits`. Le modèle ne peut donc ni renvoyer du code, ni
écrire dans l'état, ni toucher au frontend. Les mêmes bornes sont réappliquées
côté client, parce que le mode DEMO n'appelle jamais le backend.

Si l'appel échoue — quota, réseau, réponse illisible — le parseur déterministe
prend le relais et l'utilisateur garde une application qui répond.

---

## 5. Architecture

```
Instruction (langage naturel)
        │
        ▼
LLM  ou  parseur déterministe          backend/app/services/
        │
        ▼
Validation : action fermée, bornes     backend/app/simulation/validation.py
        │                              frontend/src/simulation/validation.ts
        ▼
Moteur de simulation (fonctions pures) frontend/src/simulation/simulationEngine.ts
        │
        ▼
État physiologique (courbe complète)   frames[] — un état par instant
        │
        ▼
Visualisation 3D + indicateurs         frontend/src/components/
```

```
frontend/src/
├── api/            client HTTP, seul endroit qui connaît le backend
├── components/     interface, dont three/ pour la scène 3D
├── hooks/          useSimulation : unique pont entre le moteur et React
├── pages/          composition d'écran
├── simulation/     moteur, règles, validation, parseur local, métadonnées
└── types/          vocabulaire partagé

backend/app/
├── main.py         application FastAPI + CORS
├── routes/         /api/simulate, /api/health, /api/limits
├── services/       parseur déterministe, fournisseurs LLM
├── simulation/     règles, moteur, validation
└── models/         schémas Pydantic
```

Quatre séparations tenues strictement :

* le moteur n'importe ni React ni le réseau — il se teste en Node comme en
  Python ;
* les composants n'importent jamais le moteur, seulement `useSimulation` ;
* les règles physiologiques vivent dans `rules.ts` / `rules.py` : les modifier
  ne touche ni l'IA ni la 3D ;
* le modèle 3D est une URL dans un `.env` : le changer ne touche pas au moteur.

**Ajouter une action** (par exemple `CAFFEINE`) : ajoutez-la au type
`ActionType`, ses effets dans `rules.ts`/`rules.py`, ses bornes dans
`validation.ts`/`validation.py`, ses mots-clés dans les deux parseurs. Ni la 3D
ni l'interface ne changent.

---

## 6. Mettre le projet sur GitHub

`.gitignore` exclut déjà `.env`, `node_modules/`, `dist/` et `__pycache__/`.
Seuls les `.env.example` sont versionnés.

```bash
git init
git add .
git commit -m "Body Simulator AI — MVP"
git branch -M main
git remote add origin https://github.com/<vous>/body-simulator-ai.git
git push -u origin main
```

Avant le premier push, une vérification qui coûte dix secondes :

```bash
git status --short          # aucun .env ne doit apparaître
grep -rn "sk-" --include="*.ts" --include="*.py" .
```

Si une clé a déjà été poussée, considérez-la comme compromise : révoquez-la chez
le fournisseur, la réécriture d'historique ne suffit pas.

Les fichiers `.glb` volumineux méritent Git LFS (`git lfs track "*.glb"`), ou
décommentez la ligne correspondante du `.gitignore` et distribuez le modèle à
part.

---

## 7. Déploiement

Frontend et backend sont indépendants : deux hébergeurs différents, aucun
chemin partagé, tout passe par `VITE_API_URL`.

### Frontend — Vercel

Import du dépôt → *Root Directory* : `frontend` (le reste est détecté).
Variables d'environnement : `VITE_API_URL` = URL publique du backend,
`VITE_MODEL_URL` si vous avez renommé le modèle.

### Frontend — Netlify

`netlify.toml` est fourni. *Base directory* : `frontend`, mêmes variables.

Les variables `VITE_*` sont **inscrites dans le bundle** au moment du build :
n'y mettez jamais un secret, et relancez un build après chaque modification.

### Backend — Render, Railway, Fly.io, Scaleway…

`Dockerfile` et `Procfile` sont fournis.

* commande : `uvicorn app.main:app --host 0.0.0.0 --port $PORT`
* variables : `LLM_PROVIDER`, la clé du fournisseur, et surtout
  `CORS_ORIGINS=https://votre-frontend.vercel.app` — sans quoi le navigateur
  bloquera les requêtes.

Une fois les deux en ligne : le badge d'en-tête affiche « Online — IA ».
S'il reste sur « Local — Démo », l'application fonctionne quand même — c'est le
principe — mais vérifiez `VITE_API_URL` et `CORS_ORIGINS`.
