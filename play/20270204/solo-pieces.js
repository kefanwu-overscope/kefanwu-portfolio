// Eight more pieces for the solos of FRET NOT, as data in the language of solo-songs.js (which reads them). Each is the composition alone, taken bar by bar from a printed or typeset
// score in the public domain; which score, which year and what was changed: tools/studio-play-20270119/guitar.md. The printed notes stand once more, by themselves, in
// tools/play-tests/solo-scores.mjs, and the tests compare. The accompaniment is ours, over the score's own harmony.
// A minor. Bars 0 to 59 of the piece without its repeats, right hand; 3/8 written here as 3/4, twice as long. The leap to the high e in bar 13 is beyond the neck and an octave lower.
export const ELISE = {
  key: 'elise', name: 'Für Elise', composer: 'Ludwig van Beethoven', words: 'Two notes everybody knows, and where they lead.', level: 2, keyName: 'A minor', beats: 3,
  tempo: [[0, 126], [84, 126], [108, 118], [114, 126], [168, 126], [177, 96], [180, 90]], ring: 2.6, voice: 'clean',
  sections: [['The question', 9], ['Between', 6], ['Again', 8], ['Sunshine', 15], ['Back home', 22]],
  solo: `!5 :2 - , :8 e5 d#5 | :8 e5 d#5 e5 b4 d5 c5 | :4 a4 :8 - c4 e4 a4 | :4 b4 :8 - e4 g#4 b4
    | :4 c5 :8 - e4 , e5 d#5 | =2-3 | :4 b4 :8 - e4 c5 b4
    | :4 a4 :8 - b4 , c5 d5 | !6 , :4. /e5~ :8 g4 f5 e5 | :4. d5~ :8 f4 e5 d5 | , :4. c5~ :8 e4 d5 c5
    | :4 b4 :8 - e4 e5 - | :8 - e4 e5 :4 - :8 d#5 | :4 e5 :8 - d#5 e5 , d#5 | !5 :8 e5 pd#5 e5 b4 d5 pc5
    | =3-8
    | :4 a4 :8 - , c5x3 | !7 :2 c5~ :8. f5 :16 e5 | :4 e5* d5 :8. a#5 :16 a5 | :8 a5* g5 f5 e5 d5 c5
    | , :4 a#4* a4 :16 a4 g4 a4 a#4 | :2 c5*~ :8 d5 d#5 | :4. e5*~ :8 e5 f5 a4 | !8 :2 c5*~ :8. d5 :16 b4
    | , :16 c5* g5 g4 g5 a4 g5 b4 g5 c5 g5 d5 g5 | :16 e5 g5 c6 b5 a5 g5 f5 e5 , d5 g5 f5 d5 | :16 c5 g5 g4 g5 a4 g5 b4 g5 c5 g5 d5 g5 | :16 e5 g5 c6 b5 a5 g5 f5 e5 d5 g5 f5 d5
    | :16 e5 f5 e5 d#5 e5 b4 e5 d#5 e5 b4 e5 d#5 | !6 :4. e5~ :8 b4 e5 d#5 | =36-36 | :8 e5 pd#5 e5 pd#5 e5 pd#5
    | !5 , :8 e5 d#5 e5 b4 d5 c5 | =3-8
    | :4 a4 :8 - , b4 c5 d5 | !6 :4. /e5~ :8 g4 f5 e5 | , :4. d5~ :8 f4 e5 d5 | :4. c5~ :8 e4 d5 c5
    | , :4 b4 :8 - e4 e5 - | =14-14 | :8 e5 :4 - :8 d#5 e5 , d#5 | !5 =2-8
    | :2. a4+e4+c4+a3+e3+a2*~`,
  chords: `Am | Am | Am | E | Am | Am | Am | E | Am | C | G | Am | E | E | E | Am | Am | E | Am | Am | Am | E | Am Am C7 | F
    | Bb/F | C7/F | F | F | Am/E Am/E Dm | C/G C/G G | C | C F G | C | C F G | E | E | E | E | Am | Am | E | Am | Am | Am | E | Am | C | G
    | Am | E | E | E | Am | Am | E | Am | Am | Am | E | Am`,
  parts: [
    [9, 'none none waltz3 waltz3 waltz3 none waltz3 waltz3 waltz3', 'none none one3 one3 one3 none one3 one3 one3', 'none none arp3 arp3 arp3 none arp3 arp3 arp3', 'none'],
    [6, 'waltz3 waltz3 waltz3 waltz3 none none', 'one3 one3 one3 one3 none none', 'arp3 arp3 arp3 arp3 none none', 'hold2'],
    [8, 'none waltz3 waltz3 waltz3', 'none one3 one3 one3', 'none arp3 arp3 arp3', 'hold1'],
    [15, 'soft3 soft3 soft3 soft3 soft3 soft3 soft3 soft3 soft3 soft3 soft3 stop3 none none none', 'one3 one3 one3 one3 one3 one3 one3 one3 one3 one3 one3 stop3 none none none', 'arp3 arp3 arp3 arp3 arp3 arp3 arp3 arp3 arp3 arp3 arp3 stop3 none none none', 'hold3 hold3 hold3 hold3 hold3 hold3 hold3 hold3 hold3 hold3 hold3 hold3 hold1 hold1 hold1'],
    [21, 'none waltz3 waltz3 waltz3 none waltz3 waltz3 waltz3 soft3 soft3 soft3 soft3 none none none waltz3 waltz3 waltz3 none waltz3 waltz3', 'none one3 one3 one3 none one3 one3 one3 one3 one3 one3 one3 none none none one3 one3 one3 none one3 one3', 'none arp3 arp3 arp3 none arp3 arp3 arp3 arp3 arp3 arp3 arp3 none none none arp3 arp3 arp3 none arp3 arp3', 'hold2'],
    [1, 'end3', 'stop3', 'whole', 'hold4'],
  ],
};
// G, 2/4. The voice of the first edition from the first word on: verse, the bridge in G minor, the chorus once. Each printed grace note into b is bent up to it. The band is ours, its chords and the tango of the bridge are the print's.
export const STLOUIS = {
  key: 'stlouis', name: 'St. Louis Blues', composer: 'W. C. Handy', words: 'The blues of 1914, with a tango in the middle.', level: 1, keyName: 'G', beats: 2,
  tempo: [[0, 84], [76, 84], [78, 70], [80, 56], [80, 84], [96, 84], [102, 66], [104, 60]], ring: 2.6, voice: 'mid',
  sections: [['I hate to see', 12], ['Feeling tomorrow', 12], ['Saint Louis woman', 16], ['Got the blues', 12]],
  solo: `!6 , :16 bb4^1 d5 b4 :4 g4~ :16 _ | :16 - , eb4 e4 g4 bb4 :8. pa4 | :2 g4~ | :4. g4~ :8 -
    | :16 - , e4 g4 :4 /a4~ :16 _ | :16 - , e4 g4 a4 bb4 :8. pa4 | =3-4
    | , :16 f#4 a4 f#4 d4 :4 d4~ | :8 - , :16 bb4x3 :8. pa4 | =3-4
    | !7 , :16 bb4^1 d5 b4 :8 g4 :8. g4 | =2-4
    | :16 - , e4 g4 :8 a4 :8. a4 | =2-4
    | , :16 f#4 a4 f#4 :8 d4 :8. d4 | =10-11 | :4 g4~ :16 - , d5x3
    | !8 :16 d5 :4. /d5*~ :16 _ | :16 - , c5x2 c#5 d5 :8. bb4 | :2 /a4~ | :4 _ :16 _ , c5x3
    | :16 c5 :4. /c5*~ :16 _ | :8 - , :16 c5 c#5 d5 :8. a4 | :2 g4~ | :4 _ :8 - , :16 d5x2
    | =25-27 | :4 _ :8 - , :16 c5x2
    | :16 c5 :8 c5 :4 /c5~ :16 _ | =30-30 | :4 g4~ a4~ | :4. /d5~ , :16 bb4 hb4
    | :8 g4 :16 bb4 hb4 :8 g4 :16 bb4 hb4 | :8 g4 :16 bb4 hb4 g4 a4 hb4 g4~ | :2 _ | :4 g4~ :8 - , :16 bb4 hb4
    | :8 a4 :16 g4 e4 :8 g4 :16 a4 a4^1 | :8 a4 :16 g4 e4 g4 bb4 hb4 g4~ | =43-44
    | !9 :8 d5 :16 bb4 hb4 d4 bb4 hb4 c4 | :16 _ bb4 hb4 :8 d4 :16 bb4 hb4 g4 | :2 g4~ | :2 g4+d4+b3+g3+d3+g2*~`,
  chords: `G | C7 | G | G7 | C | C7 | G | G | D7 | D7 | G | G7 | G | C7 | G | G7 | C | C7 | G | G | D7 | D7 | G | D7
    | Gm | Cm | D7 | D7 | D7 | D7 | Gm | Gm | Gm | Cm | D | D7 | D7 | D7 | Gm A7 | D7 | G | G | G | G7 | C | C7 | G | G
    | D7 | D7 | G | G`,
  parts: [
    [12, 'blues2 blues2 blues2 trot2', 'oompah', 'after', 'none'],
    [12, 'blues2 blues2 blues2 trot2', 'walk2', 'after', 'hold2'],
    [16, 'tango2 tango2 tango2 tango2 tango2 tango2 tango2 tango2 tango2 tango2 tango2 tango2 tango2 tango2 trot2 hit2', 'tango2 tango2 tango2 tango2 tango2 tango2 tango2 tango2 tango2 tango2 tango2 tango2 tango2 tango2 oompah one', 'after after after after after after after after after after after after after after after whole', 'hold3'],
    [11, 'trot2 blues2 blues2 trot2 trot2 blues2 blues2 trot2 trot2 trot2 roll2', 'walk2', 'after', 'hold4'],
    [1, 'end2', 'one', 'whole', 'hold5'],
  ],
};
// C, 2/4. Curtain, first strain, second strain without its repeat, first strain again: the right hand, an octave lower throughout, the top note alone where its chords run in sixteenths. The left hand is the band's.
export const ENTERTAINER = {
  key: 'entertainer', name: 'The Entertainer', composer: 'Scott Joplin', words: 'Ragtime: the left foot walks, the right hand trips over it.', level: 3, keyName: 'C', beats: 2,
  tempo: [[0, 76], [96, 76], [102, 66], [104, 60]], ring: 2.6, voice: 'clean',
  sections: [['Curtain', 4], ['The Entertainer', 16], ['The second strain', 16], ['Once more', 16]],
  solo: `!7 , :16 d5 e5 c5 :8 a4 :16 b4 :8 g4 | , :16 d4 e4 c4 :8 a3 :16 b3 :8 g3 | , :16 d3 e3 c3 :8 a2 :16 b2 a2 g#2 | :8 g2 - g4+d4+b3+g3 , :16 d3 d#3
    | !6 :16 e3 :8 c4* :16 e3 :8 c4 :16 e3 c4~ | :4 _ :16 _ , c5 d5 d#5 | :16 e5 c5 d5 :8 e5+g4+e4* :16 b4 :8 d5+f4+d4 | :4. c5+e4+c4~ , :16 d3 d#3
    | =5-5 | :4. _ , :16 a4 g4 | :16 f#4 a4 c5 :8 e5+e4* :16 d5 c5 a4 | :4. d5+f4+d4~ , :16 d3 d#3
    | !7 =5-7 | :4. c5+e4+c4~ , :16 c5 d5
    | :16 e5 c5 d5 :8 e5+e4* :16 c5 d5 c5 | , :16 e5 c5 d5 :8 e5+e4* :16 c5 d5 c5 | =7-7 | :4 c5+e4+c4~ :16 _ , e4 f4 f#4
    | !6 :8 g4+e4+g3 :16 a4 :8 g4+e4+g3* :16 e4 f4 f#4 | :8 g4+e4+g3 :16 a4 :8 g4+e4+g3* :16 e4 c4 g3 | :16 a3 b3 c4 d4 e4 , d4 c4 d4 | :16 g3 e4 f4 g4 a4 , g4 e4 f4
    | =21-21 | :8 g4+e4+g3 :16 a4 :8 g4+e4+g3* :16 g4 a4 a#4 | :16 b4 :8 b4+g4+d4* b4+f#4+c4* , :16 a4 f#4 d4 | :4 g4+b3~ :16 _ , e4 f4 f#4
    | !7 =21-23 | :4 c4~ :16 _ , g3 f#3 g3
    | :8 c4 :16 a3 :8 c4 :16 a3 c4 a3 | :16 g3 c4 e4 :8 g4 :16 e4 c4 g3 | :8 a3+f#3 c4+f#3 :16 e4 :8 d4+f3* :16 c4+e3* | :4. c4+e3~ , :16 d3 d#3
    | =5-12
    | !8 =13-19
    | :2 c5+g4+e4+c4+g3+c3*~`,
  chords: `G | G | G | G | C C7/G | F C/E | C/G G7 | C | C C7/G | F Cm/Eb | D7 | G | C C7/G | F C/E | C/G G7 | C | C C7/Bb | F/A Fm/Ab | C/G G7 | C | C C/G | C C/G | F Fm | C/E C/G
    | C C/G | C C/E | G/D D7 | G | C C/G | C C/G | F Fm | C/E C7 | F F#o | C/G | D7 G7 | C | =5-19 | C`,
  parts: [
    [4, 'none none none late2', 'none none none late2', 'none none none late2', 'none'],
    [16, 'rag2 rag2 rag2 trot2', 'oompah', 'stride2', 'none'],
    [16, 'rag2 rag2 rag2 rag2 rag2 rag2 rag2 roll2 trot2 trot2 trot2 trot2 slow2 slow2 slow2 roll2', 'oompah', 'stride2', 'hold2'],
    [15, 'trot2 trot2 trot2 trot2 trot2 trot2 trot2 roll2 trot2 trot2 trot2 trot2 trot2 trot2 roll2', 'oompah', 'stride2', 'hold3'],
    [1, 'end2', 'one', 'whole', 'hold5'],
  ],
};
// C minor, 2/4. The tune as it goes through the parts: strings, horns, clarinet, strings. Bars 1 to 70, 83 to 122 and the last 28 (475 to 502); what lies above d6 an octave lower.
export const FIFTH = {
  key: 'fifth', name: 'Symphony No. 5, first movement', composer: 'Ludwig van Beethoven', words: 'Four notes at the door. They do not leave.', level: 5, keyName: 'C minor', beats: 2,
  tempo: [[0, 192], [2, 192], [2, 84], [4, 84], [4, 192], [6, 192], [6, 104], [10, 104], [10, 192], [40, 192], [40, 84], [42, 84], [42, 192], [44, 192], [44, 110], [48, 110], [48, 192], [228, 192], [228, 84], [230, 84], [230, 192], [232, 192], [232, 104], [236, 104], [236, 192], [264, 192], [272, 168], [274, 110], [276, 100]], ring: 2.8, voice: 'high',
  sections: [['Fate knocks', 21], ['It will not go away', 37], ['A kinder voice', 12], ['Gathering', 12], ['Triumph', 28], ['The last word', 28]],
  solo: `!9 :8 - , g4* g4* g4* | :2 eb4*~ | :8 - , f4* f4* f4* | :2 d4*~
    | :2 _ | !5 :8 - , g4x3 | :8 eb4 ab4x3 | :8 g4 eb5x3
    | :2 c5~ | :8 _ , g4x3 | :8 d4 ab4x3 | :8 g4 f5x3
    | :2 d5~ | !6 :8 _ , g5x2 f5 | :2 eb5~ | :8 d5 g5x2 f5
    | :2 eb5~ | !8 :8 d5 , g5x2 f5 | :4 eb5 - | :4 c5+gb4* -
    | :2 g5+d5+b4*~ | !9 :8 - , ab4x3 | :2 f4*~ | :2 _
    | !5 =22-22 | :8 f4 d4x3 | :8 b3 ab3x3 | :2 g3~
    | :8 eb4 , ab4x3 | =26-28
    | !6 , :8 eb4 g4 c5x2 | :2 c5~ | :8 b4x3 d5 | :2 d5~
    | :8 c5 , c5x2 eb5 | !7 :8 eb5 d5x2 f5 | :8 f5 e5x2 g5 | :8 g5 f5x2 ab5
    | :8 ab5 g5x2 bb5 | :8 bb5 ab5x2 c6 | :8 c6 b5x2 d6 | !9 :8 c6 , eb5* eb5x2
    | :8 c6 g5* g5x2 | :8 eb5 c5* g4x2 | :8 eb4 c4* c4x2 | :8 b3 , f5* d6x2
    | :8 b5 g5* f5x2 | :8 d5 b4* g4 f4 | :8 d4 b3* c4x2 | :8 c4 , eb5* eb5x2
    | :8 c6 a5* a5x2 | :8 gb5 eb5* eb5x2 | :8 c5 a4* a4x2 | :4 a4+a3 -
    | :2 - | :4 bb4+f4+bb3 - | :8 - , bb4x3 | :2 eb4~
    | :2 f4~ | :2 bb3~ | !5 , :4 bb4 eb5 | :4 d5 eb5
    | :4 f5 c5 | :4 c5 bb4 | =63-66
    | !6 , :4 eb5 f5 | :4 gb5 f5 | :4 eb5 f5 | :4 gb5 f5
    | =71-72 | !7 =73-76
    | :4 gb5 a5 | !9 :2 bb5+bb4~ | :8 _ , c6 bb5 ab5 | :8 ab5* g5 f5 eb5
    | :8 eb5* d5 c5 d5 | :8 f5* eb5 bb4 g4 | :8 d5* c5 ab4 f4 | :8 c5* bb4 g4 eb4
    | :8 bb3* , a5 bb5 a5 | :8 bb5* a5 bb5 a5 | :8 bb5* c6 bb5 ab5 | =84-88
    | :8 bb3* , bb4 bb5x2 | :2 eb5*~ | :2 _ | :2 _
    | :8 _ f5x3 | :2 g5*~ | =99-100
    | :8 _ , bb5x3 | :4 bb5+bb4* - | :8 - bb5x3 | =106-106
    | :8 - d6x3 | :4 eb5* - | :8 c5* , g5x3 | :8 g5* g5x3
    | =112-112 | =112-112 | :2 eb5*~ | :8 - , f5x3
    | :2 d5*~ | :2 _ | !4 =6-6 | :8 eb4* ab4x3
    | :8 g4* eb5x3 | :2 c5*~ | =10-10 | =120-122
    | !9 :8 _ , g5x3 | :4 g5+c5* - | :8 - g5x3 | =128-129
    | , :4 g5+c5* g5+b4+d4* | :4 g5+c5+eb4* g5+b4+d4* | :4 g5+c5+eb4* b5+d5+g4* | :4 c6+eb5+g4* b5+d5+g4*
    | , :4 c6+eb5+g4* - | :4 b4+d4+g3* - | :2 c5+g4+eb4+c4+g3+c3*~`,
  chords: `Cm/G | Cm/Eb | G7/F | G7/D | G7/D | Cm/G | Cm | Cm | Cm | Cm | G7 | G7 | G7 | G7 | Cm | G7 | Cm | G7 | Cm | D7 | G | Fm/Ab | Fm | Fm
    | Bo/G | Bo/G | Bo/G | G | Cm | Bo/G | Bo/G | G | Cm | Cm | G/C | G/C | Cm | G7/C | C7 | Fm/C | C7 | Fm/C | G7/C | Cm | Cm | Cm | Cm | G7/B
    | G7 | G7 | G7 Cm | Ao/C | Ao/C | Ao/C | Ao/C | Ao/C | Ao/C | Bb | Bb | Eb | Bb/F | Bb | Eb | Bb Eb | Bb7/D | Bb7 | Eb | Bb Eb | Bb7/D | Bb7 | Ebm Bb7 | Ebm Bb7
    | Ebm Bb7 | Ebm Bb7 | Ebm Bb7 | Ebm Bb7 | Ebm Bb7 | Ebm Bb7 | Ebm Bb7 | Ebm Bb7 | Ebm/Bb F7 | Bb/D | Bb7/D | Eb | Bb7/F | Eb/G | Fm/Ab | Eb/Bb | Bb | Bb7/D | Bb7/D | Eb | Bb7/F | Eb/G | Fm/Ab | Eb/Bb
    | Bb | Eb | Eb | Eb | Eb | Eb | Eb | Eb | Eb | Eb | Eb | Eb | Bb7 | Eb | Cm | G | G | G | Cm/Eb | G7/F | G7/D | G7/D | Cm | Cm
    | Cm | Cm | Cm | Cm | Cm | Cm | G | Cm | G | Cm | G | Cm G | Cm G | Cm G | Cm G | Cm | G | Cm`,
  parts: [
    [5, 'knock2 hit2 knock2 hit2 none', 'knock2 one knock2 one none', 'none whole none whole none', 'none'],
    [12, 'soft2', 'one', 'none', 'hold2'],
    [4, 'trot2 trot2 hit2 hit2', 'one', 'whole', 'hold4'],
    [3, 'knock2 hit2 none', 'knock2 one none', 'none whole none', 'none'],
    [8, 'soft2', 'one', 'none', 'hold2'],
    [11, 'trot2', 'eighth2', 'none', 'hold3'],
    [13, 'drive2', 'eighth2', 'chug2', 'hold5'],
    [1, 'none', 'none', 'none', 'none'],
    [1, 'hit2', 'one', 'whole', 'stop4'],
    [4, 'knock2 hit2 hit2 hit2', 'knock2 one one one', 'none', 'none'],
    [8, 'soft2', 'oompah', 'picked2', 'hold3'],
    [12, 'soft2 soft2 soft2 soft2 trot2 trot2 trot2 trot2 drive2 drive2 drive2 build2', 'eighth2', 'none none none none after after after after chug2 chug2 chug2 chug2', 'hold3 hold3 hold3 hold3 hold4 hold4 hold4 hold4 hold5'],
    [28, 'drive2 drive2 drive2 drive2 drive2 drive2 roll2', 'eighth2', 'chug2', 'hold5'],
    [4, 'drive2 drive2 drive2 roll2', 'eighth2', 'chug2', 'hold5'],
    [4, 'hit2 knock2 hit2 none', 'one knock2 one none', 'whole none whole none', 'none'],
    [8, 'none', 'one', 'none', 'hold1'],
    [5, 'knock2 hit2', 'knock2 one', 'none whole', 'none'],
    [6, 'two2 two2 two2 two2 hit2 hit2', 'two2 two2 two2 two2 one one', 'two2 two2 two2 two2 stop stop', 'two5 two5 two5 two5 stop5 stop5'],
    [1, 'end2', 'one', 'whole', 'hold6'],
  ],
};
// A minor and A major, 2/4. The right hand: both strains, the march in octaves twice, the running part and its answer, the march once more. Without the grace notes; a printed third is its upper note alone.
export const MARCH = {
  key: 'march', name: 'Turkish March', composer: 'Wolfgang Amadeus Mozart', words: 'A drum, a cymbal, and fingers that will not stand still.', level: 8, keyName: 'A minor', beats: 2,
  tempo: [[0, 126], [156, 126], [160, 112], [162, 100]], ring: 2.6, voice: 'high',
  sections: [['The band is coming', 17], ['Closer', 16], ['Here they are', 16], ['Showing off', 24], ['And away', 8]],
  solo: `!6 :4 - , :16 b4 a4 g#4 a4 | :8 c5 - :16 d5 pc5 b4 hc5 | :8 e5 - :16 f5 pe5 d#5 he5 | :16 b5 pa5 g#5 ha5 b5 pa5 g#5 ha5
    | :4 c6*~ , :8 a5 c6 | :8 b5 a5 g5 a5 | =6-6 | :8 b5 a5 g5 f#5
    | !7 :4 e5*~ , :16 b4 pa4 g#4 ha4 | =2-8
    | :4 e5*~ , :8 e5 f5 | :8 g5x2 :16 a5 pg5 f5 pe5 | :4 d5~ :8 e5 f5 | =18-18
    | :4 d5*~ , :8 c5 d5 | :8 e5x2 :16 f5 pe5 d5 pc5 | :4 b4~ :8 c5 d5 | =22-22
    | !6 :4 b4*~ , :16 b4 pa4 g#4 ha4 | =2-4
    | :8 c6* - , a5 b5 | :8 c6 b5 a5 g#5 | :8 a5 e5 f5 d5 | :4 c5~ b4~
    | !9 .9 :4 a4*~ , :8 a5+a4 b5+b4 | :4 c#6+c#5*~ :8 a5+a4 b5+b4 | :8 c#6+c#5* b5+b4 a5+a4 g#5+g#4 | :8 f#5+f#4* g#5+g#4 a5+a4 b5+b4
    | :8 g#5+g#4* e5+e4 , a5+a4 b5+b4 | =34-35 | :8 f#5+f#4* b5+b4 g#5+g#4 e5+e4
    | :4 a5+a4*~ , :8 a5+a4 b5+b4 | =34-40
    | !7 :4 a5+a4*~ , :16 c#6 d6 c#6 b5 | :16 a5 b5 a5 g#5 f#5 a5 g#5 f#5 | :16 f5 f#5 g#5 f5 c#5 d#5 f5 c#5 | :16 f#5 f5 f#5 g#5 a5 g#5 a5 b5
    | :16 c#6* c6 c#6 c6 , c#6 d6 c#6 b5 | =50-50 | :16 e5 f#5 g#5 e5 c#5 d#5 e5 c#5 | :16 d#5 e5 f#5 d#5 c5 c#5 d#5 c5
    | !8 :4 c#5*~ , :16 e5 d5 c#5 b4 | :16 a4 b4 c#5 d5 e5 f#5 g#5 a5 | :16 a5 g#5 f#5 e5x2 d5 c#5 b4 | =58-58
    | :8 a#5* b5 , :16 e5 d5 c#5 b4 | =58-59 | :16 c#5 e5 a4 c#5 b4 d5 g#4 b4
    | :4 a4*~ , :16 c#6 d6 c#6 b5 | =50-52
    | :16 c#6* c6 c#6 c6 , c#6 c6 c#6 a#5 | :16 d6 c#6 d6 c#6 d6 c#6 d6 c#6 | :16 d6 c#6 b5 a5 g#5 a5 b5 g#5 | :16 a5 b5 c#6 f#5 f5 f#5 g#5 f5
    | !9 :4 f#5*~ , :8 a5+a4 b5+b4 | =34-40
    | , :2 a4+e4+c#4+a3+e3+a2*~`,
  chords: `Am | Am | Am | Am | Am | Em | Em | Em B7 | Em | =2-9 | C | G | C | G | Am | E | Am | E | Am | Am | Am | F | Am/E G#o | Am/C Bo/D
    | Am/E E | Am | A | A | D D#o | E | A | A | D E | A | =34-41 | F#m | C#7/G# | F#m | C#/E# | F#m | C#m/G# | G#7 | C#m E7 | A | E7/B E7/G# | A | E7 | A
    | E7/B E7/G# | A E7 | A | F#m | C#7/G# | C#7 F#m | F#m C#7 | Bm | G#o/B | F#m/C# | C#7 F#m | =34-41`,
  parts: [
    [1, 'none', 'none', 'none', 'none'],
    [16, 'trot', 'oompah', 'after', 'none'],
    [16, 'trot2', 'oompah', 'after', 'hold2'],
    [16, 'crash2 drive2 drive2 drive2 drive2 drive2 drive2 roll2', 'eighth2', 'chug2', 'hold4'],
    [8, 'trot', 'oompah', 'after', 'none'],
    [16, 'trot2 trot2 trot2 trot2 trot2 trot2 trot2 roll2', 'oompah', 'after', 'hold2'],
    [7, 'crash2 drive2 drive2 drive2 drive2 drive2 roll2', 'eighth2', 'chug2', 'hold4'],
    [1, 'end2', 'one', 'whole', 'hold6'],
  ],
};
// D minor. Bars 1 to 22 of the toccata, the sign over the first note of each call written out: the upper voice, the third call in the left hand, and the lower notes between the upper ones where both hands share the run. The last chord is ours, for the work goes on.
export const TOCCATA = {
  key: 'toccata', name: 'Toccata in D minor', composer: 'Johann Sebastian Bach', words: 'A dark church, one organ, and then the run.', level: 7, keyName: 'D minor', beats: 4,
  tempo: [[0, 66], [0, 66], [0, 27], [0.5, 27], [0.5, 66], [0.625, 66], [0.625, 34], [0.875, 34], [0.875, 66], [1, 66], [1, 62], [2, 62], [2, 66], [2, 66], [2, 27], [2.5, 27], [2.5, 66], [3, 66], [3, 60], [4, 60], [4, 66], [4, 27], [4.5, 27], [4.5, 66], [4.625, 66], [4.625, 34], [4.875, 34], [4.875, 66], [7, 66], [7, 60], [12, 60], [12, 92], [28, 92], [38, 92], [39, 70], [44, 60], [44, 60], [45, 60], [45, 92], [58, 92], [60, 70], [72, 70], [72.75, 70], [72.75, 37], [72.875, 37], [72.875, 70], [86, 70], [88, 58], [92, 50]], ring: 2.8, voice: 'high',
  sections: [['Three calls', 3], ['Quick feet', 8], ['The long run', 4], ['Lightning', 7], ['Home', 1]],
  solo: `!9 , :64 a5* pg5 :16. ha5 :32 - :64 g5 f5 e5 d5 :32 c#5 :16 d5 :8. - , :64 a4* pg4 :16. ha4 :32 - e4 f4 c#4 :16 d4 :8. -
    | , :64 a3* pg3 :16. ha3 :32 - :64 g3 f3 e3 d3 :32 c#3 :16 d3 :4. - :16 - , :4 e4+c#4+bb3*~ | :4 _ d4*~ :4. - :16 - , c#4
    | !7 :16t hd4* he4 c#4 hd4 he4 c#4 hd4* he4 c#4 :16 d4 e4 :16t hf4* hg4 e4 hf4 hg4 e4 hf4* hg4 e4 :16 f4 g4 | :16t ha4* hbb4 g4 ha4 hbb4 g4 ha4* hbb4 g4 :16 a4 :2 - , :16 c#5
    | !8 :16t hd5* he5 c#5 hd5 he5 c#5 hd5* he5 c#5 :16 d5 e5 :16t hf5* hg5 e5 hf5 hg5 e5 hf5* hg5 e5 :16 f5 g5 | :16t ha5* hbb5 g5 ha5 hbb5 g5 ha5* hbb5 g5 :16 a5 :2 - , :16 a5
    | :16t g5* bb5 e5 g5 bb5 e5 f5* a5 d5 f5 a5 d5 e5* g5 c5 e5 g5 c5 d5* f5 bb4 d5 f5 bb4 | :16t c5* e5 a4 c5 e5 a4 bb4* d5 g4 bb4 d5 g4 a4* c5 f4 a4 c5 f4 g4* bb4 e4 g4 bb4 e4
    | :16t f4* a4 d4 f4 a4 d4 e4* g4 c#4 e4 g4 c#4 :4 - , g4+e4+c#4*~ | !9 :4 _ :2. - | !7 :4 f4*~ :8. - , :16 a4 d5 e5 f5 d5 e5 f5 g5 e5
    | :16 f5 g5 a5 f5 g5 a5 bb5 g5 a5 f5 g5 e5 f5 d5 e5 c#5 | !8 :16 d5 a4 bb4 g4 a4 f4 g4 e4 f4 d4 g4 e4 f4 d4 e4 c#4 | :16 d4 a3 bb3 g3 a3 f3 g3 e3 f3 d3 g3 e3 f3 d3 e3 c#3
    | :8 d3 , :32 d4 f4 bb4 f4 c4 e4 a4 e4 bb3 d4 g4 d4 a3 c#4 e4 a4 :16 d4 bb4+f4* a3 a4+e4* bb3 g4+d4*
    | :8 a4+e4* , :32 d4 f4 bb4 f4 c4 e4 a4 e4 bb3 d4 g4 d4 a3 c#4 e4 a4 :16 d4 bb4+f4* a3 a4+e4* bb3 g4+d4*
    | :4 a4+e4*~ :32 _ , g4 f4 e4 d4 c#4 b3 c#4 a3 b3 c#4 d4 e4 f4 g4 a4 g4 f4 e4 f4 d4 f4 a4 c#5
    | !9 :32 d5 a4 b4 c#5 d5 e5 :64 f5 g5 :32 a5 :8 bb5 :16 d5 , bb5+f5* a4 a5+e5* bb4 g5+d5* :8 a5+e5+c#5* , :32 d5 f5 bb5 f5
    | :32 c5 e5 a5 e5 bb4 d5 g5 d5 a4 c#5 e5 a5 :16 d5 bb5+f5* a4 a5+e5* bb4 g5+d5* :8 a5+e5+c#5* b4+f4*
    | , :8. c#5~ :16 b4 a4 c#5 :32 e5 g5 :16 bb5 :32 a5 g5 f5 e5 f5 e5 d5 c#5 d5 c5 bb4 a4 g4 f4 e4 d4 | , :2 e5+c#5*~ :16t _ e5 c#5 bb4 c#5 bb4 c#5 e5 c#5 bb4 c#5 bb4
    | :1 d5+a4+f4+d4+a3+d3*~`,
  chords: `Dm | Dm Dm Dm C#o/D | C#o/D Dm Dm Dm | Dm | Dm | Dm | Dm | C#o Dm C Bb | Am Gm F C#o | Dm A7 A7 A7 | A7 | Dm | Dm Gm Dm Dm | Dm | Dm | Dm Am/C A7 A7 | A7 Am/C A7 A7 | A7 | Dm Gm A7 A7 | Am A7 A7 A7 | A7 A7 A7 Dm | A7 | Dm`,
  parts: [
    [1, 'none', 'none', 'none', 'none'],
    [1, 'toll', 'late', 'none', 'late4'],
    [1, 'none', 'one', 'none', 'hold4'],
    [4, 'tick', 'none', 'none', 'none'],
    [3, 'storm', 'eighth eighth one', 'chug chug none', 'hold3'],
    [1, 'stop', 'one', 'whole', 'hold5'],
    [4, 'drive drive drive build', 'eighth', 'chug', 'hold3'],
    [6, 'march march soft storm storm build', 'halfs', 'off off none off off none', 'hold4'],
    [1, 'soft', 'one', 'whole', 'hold5'],
    [1, 'end', 'one', 'whole', 'hold6'],
  ],
};
// D minor. The violin: the slow song once (bars 5 to 13, each of them two bars here), then 22 to 37 twice and 38 to 53, 2/4. Without the grace notes. The band is ours.
export const CSARDAS = {
  key: 'csardas', name: 'Csárdás', composer: 'Vittorio Monti', words: 'First it weeps, then it runs away with you.', level: 6, keyName: 'D minor', beats: 2,
  tempo: [[0, 66], [30, 66], [34, 54], [34, 132], [42, 142], [126, 142], [128, 120], [130, 104]], ring: 2.8, voice: 'high',
  sections: [['Slow, and sure of it', 17], ['Off', 16], ['Again, louder', 16], ['The last dance', 16]],
  solo: `!6 :8 - , a3 bb3 a3 | :2 /a4*~ | :8 _ f4x2 g4 | :8 f4 e4 :4 /bb4*~
    | :4. _ , :8 bb3 | !7 :8 bb3 a3 c#4 e4 | :8 g4x2 f4 c#4 | :8 e4 d4 :16 d4 c#4 d4 e4
    | :8 f4 a3 , bb3 a3 | =2-5
    | :8 bb3 a3 d4 c#4 | :4. g4*~ :8 e4 | :8 e4 d4x2 c#4 | :4 d4~ -
    | , :8 d5* d6 - bb5 | :8 - a5 - f5 | :8 e5* :4 d5~ :8 c#5 | :4. d5*~ :8 -
    | !6 , :16 d5* he5 f5 pe5 d5 he5 f5 pe5 | :16 d5* he5 f5 pe5 d5 he5 f5 d5 | :8 f5* :4 e5~ :8 eb5 | :4. e5*~ :8 -
    | !8 , :16 g5* ha5 bb5 pa5 g5 ha5 bb5 pa5 | :16 g5* ha5 bb5 pa5 g5 bb5 a5 pg5 | :16 f5* hg5 a5 pg5 f5 hg5 a5 pg5 | :16 f5* hg5 a5 pg5 f5 a5 g5 pf5
    | , :16 a4* hb4 c#5 hd5 e5 hf5 g5 ha5 | :16 bb5* pa5 g5 pf5 e5 pd5 c#5 e5 | =20-20 | :4 d5*~ -
    | =18-25
    | !9 =26-33
    | !8 , :16 c5* pb4 c5 e5 g5 bb5 g5 e5 | :16 c5* pb4 c5 e5 g5 bb5 g5 e5 | :16 bb4* pa4 bb4 hc5 d5 he5 f5 hg5 | :4. a5*~ :8 -
    | , :16 a4* pg#4 a4 c#5 e5 g5 e5 c#5 | :16 a4* pg#4 a4 c#5 e5 g5 e5 c#5 | :16 a4* pg#4 a4 hb4 c#5 hd5 e5 pd5 | :4. f5*~ :8 -
    | !9 , :16 bb5* pa5 g5 ha5 bb5 pa5 g5 ha5 | :16 bb5* pa5 g5 ha5 bb5 pa5 g5 bb5 | :16 a5* pg5 f5 hg5 a5 pg5 f5 hg5 | :16 a5* pg5 f5 hg5 a5 pg5 f5 a5
    | =30-32 | :2 d5+a4+f4+d4+a3+d3*~`,
  chords: `Dm | Dm | Dm | Dm Gm | Gm | A7 | A7 | A7 Dm | Dm | Dm | Dm | Dm Gm | Gm | Gm Dm | A7 | A7 Dm | Dm | Dm | Dm | A7 | Dm | Dm | Dm | A7
    | A7 | Gm | Gm | Dm | Dm | A7 | A7 | A7 | Dm | =18-33 | C7 | C7 | C7 | F | A7 | A7 | A7 | Dm | Gm | Gm | Dm | Dm | A7 | A7
    | A7 | Dm`,
  parts: [
    [17, 'none slow2 slow2 slow2 slow2 slow2 slow2 slow2 slow2 slow2 slow2 slow2 slow2 slow2 slow2 slow2 roll2', 'none one one one one one one one one one one one one one one one one', 'none whole whole whole whole whole whole whole whole whole whole whole whole whole whole whole whole', 'hold4'],
    [16, 'trot2 trot2 trot2 trot2 trot2 trot2 trot2 roll2', 'oompah', 'after', 'none'],
    [16, 'drive2 drive2 drive2 drive2 drive2 drive2 drive2 roll2', 'eighth2', 'chug2', 'hold3'],
    [15, 'crash2 drive2 drive2 drive2 drive2 drive2 drive2 roll2', 'eighth2', 'chug2', 'hold5'],
    [1, 'end2', 'one', 'whole', 'hold6'],
  ],
};
// E minor, a minor third below the print, as guitarists play it. Bars 1 to 52 and the last three of the work: the tune and the note between. The struck chords are an octave lower and thinner; where the note between is doubled at the octave, the upper one.
export const ASTURIAS = {
  key: 'asturias', name: 'Asturias', composer: 'Isaac Albéniz', words: 'One string keeps talking. The others hit back.', level: 10, keyName: 'E minor', beats: 3,
  tempo: [[0, 126], [144, 126], [156, 120], [162, 84], [165, 70]], ring: 2.8, voice: 'clean',
  sections: [['One string answers', 16], ['Closer', 8], ['Blows', 24], ['Back into the dark', 7]],
  solo: `!5 , :16 e3* b3x3 c4 b3 a3 b3x3 g3 b3 | :16 e3* b3x3 c4 b3 a3 b3x3 g3 b3 | =2-2 | :16 a3* b3 f#3 b3 g3 b3 a3 b3 f#3 b3 g3 b3
    | =1-3 | :16 a3* b3 f#3 b3 g3 b3 e3 b3 d3 b3 c3 b3
    | !6 , :16 b2* b3x3 c4 b3 a3 b3x3 f#3 b3 | :16 b2* b3x3 c4 b3 a3 b3x3 f#3 b3 | :16 b2* b3 f#3 b3 a3 b3x3 c4 b3 d4 b3 | :16 b3* b3 c4 b3 a3 b3x3 g3 b3 f#3 b3
    | =9-10 | :16 b2* b3 a3 b3x3 c4 b3 d4 b3x3 | :16 c4* b3 a3 b3x3 g3 b3 a3 b3 f#3 b3
    | !7 , :16 e3* b4 b3 b4 c4 b4 a3 b4 b3 b4 g3 b4 | :16 e3* b4 b3 b4 c4 b4 a3 b4 b3 b4 g3 b4 | =18-18 | :16 a3* b4 f#3 b4 g3 b4 a3 b4 f#3 b4 g3 b4
    | =17-19 | :16 a3* b4 f#3 b4 g3 b4 e3 b4 d3 b4 c3 b4
    | !9 , :16 b4+f#4+d#4+b3* b4 b3 b4 c4 b4 a3 b4 b3 b4 f#3 b4 | :16 b4+f#4+d#4+b3* b4 b3 b4 c4 b4 a3 b4 b3 b4 f#3 b4 | :16 b4+f#4+d#4+b3* b4 f#3 b4 a3 b4 b3 b4 c4 b4 d4 b4
    | :16 b3* b4 c4 b4 a3 b4 b3 b4 g3 b4 f#3 b4 | =25-27
    | :16 b3* b4 c4 b4 a3 b4 b3 b4 g3 b4 b3 b4 | , :16 b4+g4+e4* b4 b3 b4 c4 b4 a3 b4 b3 b4 g3 b4 | :16 b4+g4+e4* b4 b3 b4 c4 b4 a3 b4 b3 b4 g3 b4 | =34-34
    | =20-20 | , :16 c5+g4+e4* c5 c4 c5 d4 c5 b3 c5 c4 c5 g3 c5 | :16 c5+g4+e4* c5 c4 c5 d4 c5 b3 c5 c4 c5 g3 c5 | =38-38
    | :16 a3* c5 f#3 c5 g3 c5 a3 c5 e3 c5 f#3 c5 | , :16 b4+f#4+d#4+b3* b4 b3 b4 c4 b4 a#3 b4 b3 b4 f#3 b4 | =38-38 | :16 b4+f#4+d#4+b3* b4 b3 b4 c4 b4 a#3 b4 b3 b4 f#3 b4
    | =38-38 | , :16 b4+f#4+d#4+b3* b4 b3 b4 c4 b4 a3 b4 b3 b4 g3 b4 | =20-20 | :16 e3* b4 f#3 b4 g3 b4 a3 b4 f#3 b4 g3 b4
    | :16 e3* b4 f#3 b4 g3 b4 e3 b4 d3 b4 c3 b4 | !7 , :16 b3* b3x3 c4 b3 a3 b3x3 g3 b3 | =4-4 | :16 e3* b3 f#3 b3 g3 b3 a3 b3 f#3 b3 g3 b3
    | :16 e3* b3 f#3 b3 g3 b3 e3 b3 d3 b3 c3 b3 | !6 , :16 e3 b3x3 c4 b3 a3 b3x3 g3 b3 | :16 e3 b3x3 c4 b3 a3 b3x3 g3 b3 | :2. e4+b3+g3+e3+b2+e2*`,
  chords: `Em | Em | Em | B7 | Em | Em | Em | Em | B7 | B7 | B7 | Em | B7 | B7 | B7 | Em | Em | Em | Em | B7 | Em | Em | Em | Em
    | B | B | B7 | Em | B | B | B7 | Em | Em | Em | Em | B7 | C7/A# | C7/A# | C7/A# | B7 | B | C7/A# | B | C7/A# | B Em | B7 | Em | Em
    | Em | B7 | Em | Em | Em | Em | Em`,
  parts: [
    [16, 'none none none none none none none none flam3', 'none none none none none none none none one3', 'none', 'hold1'],
    [8, 'flam3 flam3 flam3 flam3 flam3 flam3 flam3 build3', 'one3', 'none', 'hold3'],
    [24, 'blow3 blow3 blow3 flam3 blow3 blow3 blow3 flam3 blow3 blow3 blow3 flam3 blow3 blow3 blow3 flam3 blow3 blow3 blow3 blow3 blow3 flam3 flam3 roll3', 'fall3', 'stop3 stop3 stop3 none stop3 stop3 stop3 none stop3 stop3 stop3 none stop3 stop3 stop3 none stop3 stop3 stop3 stop3 stop3 none none none', 'hold5'],
    [6, 'flam3', 'one3', 'none', 'hold2'],
    [1, 'end3', 'stop3', 'whole', 'hold4'],
  ],
};
