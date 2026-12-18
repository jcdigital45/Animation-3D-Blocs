// Version francaise : trois niveaux de calcul. "haute" = reglages d'origine du moteur.
export type Qualite = "rapide" | "normale" | "haute";
const NIVEAUX = {
  haute: { echelle: 2, ombre: 4096, flou: 8, msaa: 4, ao: 16 },
  normale: { echelle: 1, ombre: 4096, flou: 6, msaa: 4, ao: 12 },
  rapide: { echelle: 2 / 3, ombre: 2048, flou: 3, msaa: 4, ao: 6 },
};
export const reglage = { ...NIVEAUX.haute };
export const choisirQualite = (q?: string) => Object.assign(reglage, NIVEAUX[(q ?? "haute") as Qualite] ?? NIVEAUX.haute);
export const echelleDe = (q?: string) => (NIVEAUX[(q ?? "haute") as Qualite] ?? NIVEAUX.haute).echelle;
