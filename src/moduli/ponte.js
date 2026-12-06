// ------------------------------------------------------------------------------------------------
// Ponte tra i moduli e il codice non ancora diviso in moduli.
//
// Il build (scripts/build.mjs) riunisce questo file e tutto quello che importa in
// un unico script, caricato prima del blocco principale. Qui ogni modulo viene
// reso disponibile con il suo nome di sempre, così il codice vecchio lo trova.
// Quando tutto sarà diviso in moduli, questo file sparirà.
// ------------------------------------------------------------------------------------------------

import { knob } from "./componenti/manopola.js";
import * as i18n from "../i18n/index.js";

Object.assign(globalThis, { knob, i18n });
