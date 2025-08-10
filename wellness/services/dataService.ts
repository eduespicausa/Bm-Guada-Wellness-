
import type { RawWellnessDataRow, WellnessEntry } from '../types';

declare const Papa: any;

const ORIGINAL_SHEET_URL = 'https://docs.google.com/spreadsheets/d/e/2PACX-1vQxjFCspbHDXkqq3bkcUP13ZNxJsX5FMb6Ha2mcfCoKQD6oRA-Pe0TkmqbqeW5I4W7b7USGFG35ESYJ/pub?output=csv';
const PROXIED_SHEET_URL = `https://corsproxy.io/?${encodeURIComponent(ORIGINAL_SHEET_URL)}`;

/**
 * Normalizes a string for robust comparison by trimming whitespace and converting to lowercase.
 */
const normalize = (str: string | undefined): string => (str || '').trim().toLowerCase();

/**
 * Finds the first actual header from a list that includes a given substring.
 * @param actualHeaders The list of headers from the CSV file.
 * @param substring The substring to search for (case-insensitive).
 * @returns The original, unmodified header name if found, otherwise undefined.
 */
const findHeader = (actualHeaders: string[], substring: string): string | undefined => {
  const normalizedSubstring = normalize(substring);
  return actualHeaders.find(h => normalize(h).includes(normalizedSubstring));
};

/**
 * Robustly parses a date string in 'DD/MM/YYYY HH:MM:SS' format into a UTC Date object.
 * @param dateString The date string to parse.
 * @returns A Date object set to UTC, or null if parsing fails.
 */
const parseCustomDate = (dateString: string): Date | null => {
    if (!dateString) return null;
  
    const parts = dateString.trim().split(' ');
    if (parts.length < 1) return null;

    const dateParts = parts[0].split('/');
    if (dateParts.length !== 3) return null;

    const timeParts = parts.length > 1 ? parts[1].split(':') : ['0', '0', '0'];
    
    // In "Fecha de hoy" there may not be time parts, this is fine
    const validTimeParts = timeParts.length === 3 ? timeParts : ['0', '0', '0'];


    const [day, month, year] = dateParts.map(Number);
    const [hour, minute, second] = validTimeParts.map(Number);

    // Check for NaN after parsing, which indicates invalid parts
    if (isNaN(day) || isNaN(month) || isNaN(year) || isNaN(hour) || isNaN(minute) || isNaN(second)) {
        return null;
    }

    // JavaScript's Date month is 0-indexed (0=Jan, 1=Feb, etc.)
    // We use Date.UTC to create a timestamp that is timezone-agnostic.
    const utcTimestamp = Date.UTC(year, month - 1, day, hour, minute, second);
    const date = new Date(utcTimestamp);
    
    // Final check to ensure the constructed date is valid.
    if (isNaN(date.getTime())) {
        return null;
    }
  
    return date;
};


export const fetchWellnessData = async (): Promise<WellnessEntry[]> => {
  try {
    const response = await fetch(PROXIED_SHEET_URL);
    if (!response.ok) {
      throw new Error(`Error de HTTP conectando al proxy. Estado: ${response.status}`);
    }
    
    let csvText = await response.text();
    if (typeof csvText !== 'string' || !csvText.trim()) {
        throw new Error("El proxy devolvió contenido vacío o inválido.");
    }
    
    // Pre-processing: Skip the first line if it's just the sheet name (doesn't contain a comma)
    const lines = csvText.trim().split('\n');
    if (lines.length > 1 && !lines[0].includes(',')) {
      csvText = lines.slice(1).join('\n');
    }

    return new Promise((resolve, reject) => {
      Papa.parse(csvText, {
        header: true,
        skipEmptyLines: true,
        complete: (results: { data: { [key: string]: string }[], errors: any[], meta: any }) => {
          if (results.errors.length > 0 && results.data.length === 0) {
            console.error("Errores de parseo:", results.errors);
            return reject(new Error("Error al procesar los datos CSV. El archivo podría estar dañado o tener problemas de formato."));
          }
          
          if (results.data.length === 0) {
              return reject(new Error("La hoja de Google parece estar vacía o no se pudo leer correctamente. Asegúrate de que tenga datos y que el enlace sea correcto."));
          }
          
          const actualHeaders = results.meta.fields || [];
          if (actualHeaders.length === 0) {
              return reject(new Error("No se pudieron leer las cabeceras del archivo CSV."));
          }

          // Robustly find each required header using substring matching
          const headerMapping = {
            date: findHeader(actualHeaders, 'fecha de hoy'),
            player: findHeader(actualHeaders, 'nombre'),
            fatigue: findHeader(actualHeaders, 'fatiga general'),
            tiredness: findHeader(actualHeaders, 'cansancio'),
            soreness: findHeader(actualHeaders, 'dolor (molestias/lesiones)'), // Specific to avoid collision
            stress: findHeader(actualHeaders, 'estrés psicológico'),
            painDesc: findHeader(actualHeaders, 'si hay dolor')
          };
          
          // Verify that the most critical headers were found
          if (!headerMapping.date || !headerMapping.player) {
            console.error("No se encontraron las columnas críticas 'Fecha de hoy' o 'Nombre'.", "Cabeceras actuales:", actualHeaders);
            return reject(new Error("No se encontraron las columnas esenciales 'Fecha de hoy' o 'Nombre' en la hoja. Por favor, revisa los nombres de las columnas."));
          }

          const processedData = results.data
            .map((row, index) => {
              const dateStr = row[headerMapping.date!];
              const player = row[headerMapping.player!];

              // Skip row if essential data is missing
              if (!dateStr || !player) return null;

              const date = parseCustomDate(dateStr);
              if (!date) {
                console.warn(`Formato de fecha inválido o no procesable en la fila ${index + 2}:`, dateStr);
                return null;
              }
              
              const entry: Partial<WellnessEntry> = {
                date: date,
                player: player.trim(),
                generalFatigue: headerMapping.fatigue ? parseInt(row[headerMapping.fatigue], 10) || 0 : 0,
                physicalTiredness: headerMapping.tiredness ? parseInt(row[headerMapping.tiredness], 10) || 0 : 0,
                muscleSoreness: headerMapping.soreness ? parseInt(row[headerMapping.soreness], 10) || 0 : 0,
                psychologicalStress: headerMapping.stress ? parseInt(row[headerMapping.stress], 10) || 0 : 0,
                painDescription: headerMapping.painDesc && row[headerMapping.painDesc] ? row[headerMapping.painDesc].trim() : 'Sin descripción'
              };

              return entry as WellnessEntry;
            })
            .filter((entry): entry is WellnessEntry => entry !== null)
            .sort((a, b) => a.date.getTime() - b.date.getTime());
          
          if (processedData.length === 0 && results.data.length > 0) {
              return reject(new Error("Se leyeron datos de la hoja, pero no se pudieron procesar. Normalmente, esto significa que a todas las filas les falta 'Fecha de hoy' o 'Nombre'."));
          }

          resolve(processedData);
        },
        error: (error: Error) => {
          console.error("Error de PapaParse:", error);
          reject(error);
        },
      });
    });
  } catch (error) {
    console.error("Error al obtener o procesar datos de bienestar:", error);
    if (error instanceof Error) {
        throw new Error(`No se pudo obtener los datos de bienestar. Motivo: ${error.message}`);
    }
    throw new Error('Ocurrió un error desconocido al obtener los datos de bienestar.');
  }
};