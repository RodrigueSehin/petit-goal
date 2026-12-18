#!/bin/zsh
# En développement, Vite ne sert le projet que sur ce Mac.
cd -- "${0:A:h}" || exit 1
for candidate in "${NVM_DIR:-$HOME/.nvm}/versions/node/v22.22.2/bin/node"   "${commands[node]:-}" /opt/homebrew/bin/node /usr/local/bin/node; do
  if [[ -x "$candidate" ]] && "$candidate" -e 'const [m,n]=process.versions.node.split(".").map(Number); process.exit(m>22||(m===22&&n>=22)?0:1)'; then
    node_exe="$candidate"
    break
  fi
done
if [[ -z "$node_exe" || ! -f node_modules/vite/bin/vite.js ]]; then
  print -r -- "Vérifie Node.js 22.22.2 puis lance npm ci dans le dossier du projet."
  read -r "?Entrée pour fermer. "
  exit 1
fi
print -r -- "Petit Goal · Développement local. Ctrl + C pour arrêter."
print -r -- "Pour tester les tirs au but, choisis Test pénos · Dev dans les modes."
"$node_exe" node_modules/vite/bin/vite.js --host 127.0.0.1 --port 5177 --open
