// Letter energy values and the eight core letters. A word's base points are
// the sum of its letters' values; a word that starts with a core letter
// overcharges the reactor (double points, bonus seconds).
export const LETTER_VALUES = {
  A: 1, B: 3, C: 3, D: 2, E: 1, F: 4, G: 2, H: 4, I: 1, J: 8, K: 5, L: 1,
  M: 3, N: 1, O: 1, P: 3, Q: 10, R: 1, S: 1, T: 1, U: 1, V: 4, W: 4, X: 8,
  Y: 4, Z: 10,
};

export const CORE_LETTERS = ['F', 'J', 'K', 'Q', 'V', 'W', 'X', 'Z'];

export function isCoreLetter(letter) {
  return CORE_LETTERS.indexOf(letter) !== -1;
}

export function letterValue(letter) {
  return LETTER_VALUES[letter] ?? 1;
}

export function wordValue(word) {
  let total = 0;
  for (let i = 0; i < word.length; i += 1) total += letterValue(word[i]);
  return total;
}
