// Découpe un fichier de migration : chaque instruction finit par « ; » en fin
// de ligne et le fichier n'a pas d'autre « ; ». Les commentaires -- sautent.
export const statements=text=>text.split('\n').filter(l=>!l.trim().startsWith('--')).join('\n')
  .split(/;\s*$/m).map(s=>s.trim()).filter(Boolean)
