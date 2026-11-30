import { communityScore } from '../../src/activities/communityScore';
import { typicalVisitMinutes } from '../../src/activities/interests';
import { communityTags } from '../../src/activities/reviewTags';

describe('communityScore', () => {
  // Input: Google's rating 4.5 from 10 ratings and two reviews worth 9 stars, with no verified reviews given at all
  // Expected behavior: missing verified counts count as none
  // Expected output: (5 x 4 + 4.5 x 10 + 9) / (5 + 10 + 2) = 4.35
  test('Scores without verified reviews', () => {
    expect(communityScore({ googleRating: 4.5, googleRatingCount: 10, reviewCount: 2, reviewRatingSum: 9 }, 4)).toBe(4.35);
  });

  // Input: no Google rating, no reviews
  // Expected behavior: with nothing to go on, the place gets the city's mean rating
  // Expected output: 4.2, the city mean
  test('Scores a place nobody has rated', () => {
    expect(communityScore({ googleRating: null, googleRatingCount: 0, reviewCount: 0, reviewRatingSum: 0 }, 4.2)).toBe(4.2);
  });
});

describe('typicalVisitMinutes', () => {
  // Input: a place with no interest tags
  // Expected behavior: it gets the default visit length
  // Expected output: 60 minutes
  test('A place without interests', () => {
    expect(typicalVisitMinutes([])).toBe(60);
  });
});

describe('communityTags', () => {
  // Input: no tag counts at all
  // Expected behavior: no tag is the most reported, so none is shown
  // Expected output: every tag null
  test('A place with no tags reported', () => {
    expect(communityTags(new Map())).toEqual({ bestTimeOfDay: null, cost: null, setting: null });
  });
});
