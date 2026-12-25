/** Solo los nombres, para no cargar todos los datos de rivales en la pantalla de inicio. */
const N: Record<string, string> = { nico: 'Nico', carmen: 'Carmen', tomas: 'Tomás', lucia: 'Lucía', bruno: 'Bruno', ines: 'Inés', mateo: 'Mateo', valeria: 'Valeria', aurelio: 'Aurelio', sombra: 'Sombra', eco: 'Eco' };
export const rivalName = (id: string): string => N[id] ?? 'tu rival';
