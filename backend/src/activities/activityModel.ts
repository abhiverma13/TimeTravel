import { type HydratedDocument, Schema, model } from 'mongoose';

import { INTEREST_TAGS, type InterestTag } from './interests';
import type { OpeningPeriod } from './openingHours';
import { BUSINESS_STATUSES, type BusinessStatus } from './placesClient';
import { COST_LEVELS, type CostLevel, TAG_VALUES, type TagValue } from './reviewTags';

export interface Activity {
  placeId: string;
  cityKey: string;
  name: string;
  address: string;
  /** GeoJSON point: coordinates are [longitude, latitude]. */
  location: { type: 'Point'; coordinates: number[] };
  interests: InterestTag[];
  durationMinutes: number;
  googleRating: number | null;
  googleRatingCount: number;
  /** Google's price level, when it has one. */
  priceLevel?: CostLevel | undefined;
  /** null means Google has no hours for this place. */
  openingHours: OpeningPeriod[] | null;
  reviewCount: number;
  reviewRatingSum: number;
  /** Count and rating sum of the verified reviews among them, which count a second time in the score. */
  verifiedReviewCount: number;
  verifiedRatingSum: number;
  /** Sum and count of the visit lengths travellers reported in reviews. */
  reportedDurationSum: number;
  reportedDurationCount: number;
  /** How many reviews carry each structured tag value. */
  tagCounts: Record<TagValue, number>;
  /** Google's business status, and when it was last asked, for spotting closed venues on trips under way. */
  businessStatus?: BusinessStatus | undefined;
  statusCheckedAt?: Date | undefined;
}

const openingPeriodSchema = new Schema<OpeningPeriod>(
  {
    day: { type: Number, required: true, min: 0, max: 6 },
    openMinute: { type: Number, required: true, min: 0, max: 1440 },
    closeMinute: { type: Number, required: true, min: 0, max: 1440 },
  },
  { _id: false },
);

const activitySchema = new Schema<Activity>(
  {
    placeId: { type: String, required: true, unique: true },
    cityKey: { type: String, required: true, index: true },
    name: { type: String, required: true },
    address: { type: String, default: '' },
    location: {
      type: { type: String, enum: ['Point'], required: true },
      coordinates: { type: [Number], required: true },
    },
    interests: { type: [{ type: String, enum: INTEREST_TAGS }], default: [] },
    durationMinutes: { type: Number, required: true, min: 1 },
    googleRating: { type: Number, default: null },
    googleRatingCount: { type: Number, default: 0 },
    priceLevel: { type: String, enum: COST_LEVELS },
    openingHours: { type: [openingPeriodSchema], default: null },
    reviewCount: { type: Number, default: 0 },
    reviewRatingSum: { type: Number, default: 0 },
    verifiedReviewCount: { type: Number, default: 0 },
    verifiedRatingSum: { type: Number, default: 0 },
    reportedDurationSum: { type: Number, default: 0 },
    reportedDurationCount: { type: Number, default: 0 },
    tagCounts: Object.fromEntries(TAG_VALUES.map((value) => [value, { type: Number, default: 0 }])),
    businessStatus: { type: String, enum: BUSINESS_STATUSES },
    statusCheckedAt: { type: Date },
  },
  { timestamps: true },
);
activitySchema.index({ location: '2dsphere' });

export type ActivityDocument = HydratedDocument<Activity>;
export const ActivityModel = model<Activity>('Activity', activitySchema);

/** Records when a city's catalogue was last pulled from Google Places, for cache expiry. */
export interface CityCatalogue {
  cityKey: string;
  displayName: string;
  fetchedAt: Date;
  meanRating: number;
  activityCount: number;
  /** When the last refresh from Google Places failed; the cached catalogue is served without asking again for an hour. */
  refreshFailedAt?: Date | undefined;
}

const cityCatalogueSchema = new Schema<CityCatalogue>({
  cityKey: { type: String, required: true, unique: true },
  displayName: { type: String, required: true },
  fetchedAt: { type: Date, required: true },
  meanRating: { type: Number, required: true },
  activityCount: { type: Number, required: true },
  refreshFailedAt: { type: Date },
});

export const CityCatalogueModel = model<CityCatalogue>('CityCatalogue', cityCatalogueSchema);

/** A live place search already sent to Google Places for a city, kept so the same search is not paid for again. */
export interface PlaceSearch {
  cityKey: string;
  /** The searched text, lower case with single spaces. */
  query: string;
  /** The Google place ids it found, in the city. */
  placeIds: string[];
  searchedAt: Date;
}

const placeSearchSchema = new Schema<PlaceSearch>({
  cityKey: { type: String, required: true },
  query: { type: String, required: true },
  placeIds: { type: [String], default: [] },
  searchedAt: { type: Date, required: true },
});
placeSearchSchema.index({ cityKey: 1, query: 1 }, { unique: true });

export const PlaceSearchModel = model<PlaceSearch>('PlaceSearch', placeSearchSchema);

/** Case- and whitespace-insensitive key, so "vancouver " and "Vancouver" share one catalogue. */
export function toCityKey(city: string): string {
  return city.trim().replace(/\s+/g, ' ').toLowerCase();
}
