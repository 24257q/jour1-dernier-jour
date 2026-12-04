/**
 * Texte à deux versions : courante, et « lecture facile » (FALC).
 * Les deux sont rendues ; le CSS n'affiche que celle du mode choisi
 * (attribut data-easy sur <html>, posé avant le premier affichage).
 * L'autre est en display: none, donc ignorée aussi par les lecteurs d'écran.
 */
export function Ez({ text, easy }: { text: string; easy?: string }) {
  if (!easy || easy === text) return <>{text}</>;
  return (
    <>
      <span className="easy-off">{text}</span>
      <span className="easy-on">{easy}</span>
    </>
  );
}
