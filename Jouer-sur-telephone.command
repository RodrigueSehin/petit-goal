#!/bin/zsh
# Lancement ponctuel par double-clic depuis le Finder. Ne change aucun réglage réseau.
export LANG=fr_FR.UTF-8
export LC_ALL=fr_FR.UTF-8

petit_goal_diagnostic() {
  print -r -- "$1"
  if [[ -t 0 ]]; then
    read -r "?Appuie sur Entrée pour fermer cette fenêtre. "
  fi
  exit 1
}

cd -- "${0:A:h}" || petit_goal_diagnostic "Dossier de Petit Goal introuvable."
if [[ ! -f portable/Petit-Goal.html || ! -s portable/Petit-Goal.html || -L portable/Petit-Goal.html ]]; then
  petit_goal_diagnostic "La page portable/Petit-Goal.html manque ou est vide. Depuis ce projet, lance npm run portable."
fi
if [[ ! -f node_modules/qrcode/package.json ]]; then
  petit_goal_diagnostic "La bibliothèque de codes QR manque. Depuis ce projet, lance npm ci."
fi

# Finder n’initialise pas forcément NVM. Chercher le binaire sans charger le profil du shell.
node_exe=""
for candidate in "${NVM_DIR:-$HOME/.nvm}/versions/node/v22.22.2/bin/node" \
  "$HOME/.nvm/versions/node/v22.22.2/bin/node" "${commands[node]:-}" \
  /opt/homebrew/bin/node /usr/local/bin/node; do
  if [[ -x "$candidate" ]] && "$candidate" -e 'const [major,minor]=process.versions.node.split(".").map(Number);process.exit(major>22||(major===22&&minor>=22)?0:1)'; then
    node_exe="$candidate"
    break
  fi
done
if [[ -z "$node_exe" ]]; then
  petit_goal_diagnostic "Node.js compatible introuvable. La version utilisée par le projet est 22.22.2."
fi

print -r -- "Petit Goal  ·  Lien temporaire pour ton téléphone"
if ! "$node_exe" scripts/phone.mjs; then
  petit_goal_diagnostic "Partage indisponible. Consulte docs/telephone.md pour le diagnostic."
fi
