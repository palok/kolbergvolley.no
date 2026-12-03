# KolbergVolley.no

Hjemmesiden til Kolberg Volleyballklubb.

Siden er laget med [Hugo](https://gohugo.io/).

## Forenklet arkitektur

Prosjektet er forenklet og ryddet opp:
- **Null eksterne temaavhengigheter**: Eget, rent og responsivt layout i `layouts/` og ren CSS i `static/css/style.css`.
- **Ingen Dart Sass eller Node/NPM nødvendig**: Bygges med standard Hugo på under 500 ms.
- **Ingen Git-submoduler**: Klones som et helt vanlig Git-repository.
- **Ryddig Git-historikk**: Genererte mapper (`public/`, `server/`) er fjernet fra versjonskontroll og ignoreres via `.gitignore`.

## Gjøre endringer lokalt

1. Klon repoet:
   ```bash
   git clone <repo-url>
   cd kolbergvolley
   ```

2. Start lokal utviklingsserver:
   ```bash
   hugo server -D
   ```
   Åpne `http://localhost:1313/` i nettleseren.

3. Rediger innhold under `content/` (skrevet i vanlig Markdown).

## Laste opp endringer til server

Nettsiden er hostet hos [Subsys.no](https://subsys.no/) og opplastingen skjer automatisk via GitHub Actions når endringer pushes til `main` branch.

## SSL/HTTPS

Sidene er kryptert med [Let's Encrypt](https://letsencrypt.org/) og dette er håndtert av Subsys.
