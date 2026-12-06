// WORDWELL's dictionary: 250 common English words, grouped by length. The words
// are ordinary everyday words (no names, no trademarks), picked so every round
// can be built from them. A round draws 6 fresh words from the lengths that
// round allows, so a game never repeats a word list right away.
export const WORDS_BY_LENGTH = {
  3: [
    'ACE', 'ACT', 'ADD', 'AGE', 'AGO', 'AIR', 'ALL', 'AND', 'ANT', 'APE',
    'ARC', 'ARM', 'ART', 'ASH', 'ASK', 'BAD', 'BAG', 'BAR', 'BAT', 'BAY',
    'BED', 'BEE', 'BET', 'BIG', 'BIN', 'BIT', 'BOW', 'BOX', 'BOY', 'BUS',
    'BUT', 'BUY', 'CAB', 'CAN', 'CAP', 'CAR', 'CAT', 'COW', 'CRY', 'CUP',
    'CUT', 'DAY', 'DEN', 'DEW', 'DID', 'DIE', 'DIG', 'DIM', 'DIP', 'DOG',
  ],
  4: [
    'ABLE', 'ACID', 'AGED', 'ARMY', 'BABY', 'BACK', 'BALL', 'BAND', 'BANK',
    'BARE', 'BARK', 'BARN', 'BASE', 'BATH', 'BEAM', 'BEAN', 'BEAR', 'BEAT',
    'BEEF', 'BEEN', 'BELL', 'BELT', 'BEND', 'BEST', 'BIKE', 'BILL', 'BIRD',
    'BITE', 'BLOW', 'BLUE', 'BOAT', 'BODY', 'BOLD', 'BOLT', 'BOMB', 'BOND',
    'BONE', 'BOOK', 'BOOM', 'BOOT', 'BORN', 'BOSS', 'BOTH', 'BOWL', 'BULB',
    'BURN', 'BUSH', 'BUSY', 'CAKE', 'CALM',
  ],
  5: [
    'ABOUT', 'ABOVE', 'ACTOR', 'ACUTE', 'ADMIT', 'ADOPT', 'ADULT', 'AFTER',
    'AGAIN', 'AGENT', 'AGREE', 'AHEAD', 'ALARM', 'ALBUM', 'ALERT', 'ALIEN',
    'ALIGN', 'ALIKE', 'ALIVE', 'ALLOW', 'ALONE', 'ALONG', 'ALOUD', 'ALPHA',
    'ALTAR', 'AMBER', 'AMEND', 'ANGEL', 'ANGER', 'ANGLE', 'ANGRY', 'ANKLE',
    'APPLE', 'APPLY', 'ARENA', 'ARGUE', 'ARISE', 'ARMOR', 'ARROW', 'ASHES',
    'ASIDE', 'ASSET', 'ATLAS', 'ATOMS', 'AUDIO', 'AUDIT', 'AVOID', 'AWAKE',
    'AWARD', 'AWARE',
  ],
  6: [
    'ABSENT', 'ABSORB', 'ACCENT', 'ACCEPT', 'ACCESS', 'ACCUSE', 'ACROSS',
    'ACTION', 'ACTIVE', 'ACTUAL', 'ADVICE', 'ADVISE', 'AFFECT', 'AFFORD',
    'AFRAID', 'AGENCY', 'AGENDA', 'AGREED', 'ALMOST', 'ALWAYS',
    'AMAZED', 'AMOUNT', 'ANCHOR', 'ANIMAL', 'ANSWER', 'ANYONE', 'ANYWAY',
    'APPEAL', 'APPEAR', 'AROUND', 'ARRIVE', 'ARTIST', 'ASHORE', 'ASPECT',
    'ASSIST', 'ASSUME', 'ATTACK', 'ATTEND', 'AUGUST', 'AUTHOR', 'AUTUMN',
    'AVENUE', 'ABROAD', 'AWAKEN', 'BACKED', 'BANANA', 'BANNER',
    'BARREL', 'BASKET',
  ],
  7: [
    'ABANDON', 'ABILITY', 'ABSENCE', 'ABSOLVE', 'ACADEMY', 'ACCOUNT',
    'ACCUSED', 'ACHIEVE', 'ACQUIRE', 'ADDRESS', 'ADVANCE', 'ADVISOR',
    'AGAINST', 'AIRPORT', 'ALARMED', 'ALCOHOL', 'ALREADY', 'AMAZING',
    'AMONGST', 'ANALYSE', 'ANCIENT', 'ANOTHER', 'ANXIETY', 'ANYBODY',
    'APPLIED', 'APPOINT', 'APPROVE', 'ARRANGE', 'ARRIVAL', 'ARTICLE',
    'ARTWORK', 'ASHAMED', 'ASSAULT', 'ASSUMES', 'ASSISTS', 'ASSIGNS',
    'ASSUMED', 'ATHLETE', 'ATTEMPT', 'ATTRACT', 'AUDIBLE', 'AVOIDED',
    'AWARDED', 'BACKING', 'BALANCE', 'BALLOON', 'BANANAS', 'BANKING',
    'BARRIER', 'BATTERY',
  ],
};

// English letter frequency, used for the filler letters that are not needed by
// any target word (a weighted bag, not a flat alphabet, so the well reads like
// real letters, not alphabet soup).
const FREQUENCY_BAG =
  'EEEEEEEEEEEEAAAAAAAAAIIIIIIIIOOOOOOOONNNNNNRRRRRRTTTTTTLLLLSSSSUUUUDDDDGGGBBCCMMPPFFHHVVWWYYKJXQZ';

/** Pick 6 distinct words for `round` (1-based) from the lengths that round allows. */
export function pickRoundWords(random, round) {
  const minLen = Math.min(3 + Math.floor((round - 1) / 2), 6);
  const maxLen = Math.min(minLen + 1, 7);
  const pool = [];
  for (let len = minLen; len <= maxLen; len += 1) pool.push(...WORDS_BY_LENGTH[len]);
  const words = [];
  const used = new Set();
  while (words.length < 6 && used.size < pool.length) {
    const word = pool[Math.floor(random() * pool.length)];
    if (used.has(word)) continue;
    used.add(word);
    words.push(word);
  }
  return words;
}

/** A random filler letter, weighted by English frequency. */
export function fillerLetter(random) {
  return FREQUENCY_BAG[Math.floor(random() * FREQUENCY_BAG.length)];
}

/** Total word count, for the title screen and the README. */
export const WORD_COUNT = Object.values(WORDS_BY_LENGTH).reduce(
  (sum, list) => sum + list.length,
  0,
);
