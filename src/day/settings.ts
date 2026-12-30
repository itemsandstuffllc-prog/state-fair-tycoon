import data from './day.json';

/** Every timing and limit of a day on the grounds. The numbers live in day.json: `secondsPerHour` real seconds for a fair hour, `longestFrame` in real seconds, `clockStep` and `sunStep` in fair minutes. `news` are the choices for the news of the night: the panel opens by itself, or stays closed. `kept` has the names under which the browser keeps a choice of the player between visits. `short` is for the morning's line on zones that had too few officers: the `least` share missing that is worth a line, the smaller share that is worth one in a zone where something was `found`, how many zones are `named`, and the words for the share that was `there`, each up to its own end. */
export const DAY = data;
