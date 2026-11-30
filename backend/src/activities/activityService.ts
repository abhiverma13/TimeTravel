import mongoose, { Types, isValidObjectId } from 'mongoose';

import { UserModel } from '../auth/userModel';
import { type GeoPoint, haversineKm } from '../shared/geo';
import { HttpError } from '../middleware/errorHandler';
import { isDuplicateKeyError } from '../shared/mongo';
import { type ActivityDocument, ActivityModel, type CityCatalogue, CityCatalogueModel, toCityKey } from './activityModel';
import { DEFAULT_CITY_MEAN_RATING, cityMeanRating, communityScore } from './communityScore';
import { INTEREST_TAGS, type InterestTag, SEARCH_PHRASE_BY_TAG, interestsForPlace, typicalVisitMinutes } from './interests';
import { type OpeningPeriod, toOpeningPeriods } from './openingHours';
import type { PlaceResult, PlacesClient } from './placesClient';
import { type ReviewDocument, type ReviewDto, ReviewModel, reviewTagsOf, toReviewDto } from './reviewModel';
import { type CommunityTags, type CostLevel, type ReviewTags, TAG_VALUES, communityTags, tagCounterChanges, visitMinutes } from './reviewTags';

/** Google Places results are reused for a week before the city is fetched again. */
export const CATALOGUE_TTL_MS = 7 * 24 * 60 * 60 * 1000;
/** After a failed refresh, how long a stale catalogue is served before Google Places is asked again. */
export const REFRESH_RETRY_MS = 60 * 60 * 1000;
/** A review written this close to the place, on a day it is in the traveller's trip, is verified. */
export const VERIFIED_RADIUS_M = 150;
const METRES_PER_KM = 1000;
const REVIEW_LIST_LIMIT = 50;
/** How many times a review save is tried when another save of the same review gets in first. */
const REVIEW_SAVE_ATTEMPTS = 3;
const FORMER_TRAVELLER = 'Former traveller';

/** A place together with the interest searches that returned it. */
export interface TaggedPlace extends PlaceResult {
  foundBy: InterestTag[];
}

/** The activity shape the front-end and the Trip Engine read. */
export interface ActivityDto {
  id: string;
  name: string;
  address: string;
  location: { lat: number; lng: number };
  interests: InterestTag[];
  /** Typical visit length, replaced by travellers' reported average once enough have reported it. */
  durationMinutes: number;
  communityTags: CommunityTags;
  googleRating: number | null;
  googleRatingCount: number;
  /** What a visit costs: what travellers reported most, otherwise Google's price level; null when neither is known. */
  cost: CostLevel | null;
  reviewCount: number;
  /** Reviews written at the place on a day it was in the reviewer's trip. */
  verifiedReviewCount: number;
  communityScore: number;
  /** null when opening hours are unknown. */
  openingHours: OpeningPeriod[] | null;
}

function tagCountsOf(activity: ActivityDocument): Map<string, number> {
  return new Map(TAG_VALUES.map((value) => [value, Number(activity.get(`tagCounts.${value}`) ?? 0)]));
}

export function toActivityDto(activity: ActivityDocument, meanRating: number): ActivityDto {
  const [lng = 0, lat = 0] = activity.location.coordinates;
  const tags = communityTags(tagCountsOf(activity));
  return {
    id: activity._id.toString(),
    name: activity.name,
    address: activity.address,
    location: { lat, lng },
    interests: [...activity.interests],
    durationMinutes: visitMinutes(activity.reportedDurationSum, activity.reportedDurationCount, activity.durationMinutes),
    communityTags: tags,
    googleRating: activity.googleRating,
    googleRatingCount: activity.googleRatingCount,
    cost: tags.cost ?? activity.priceLevel ?? null,
    reviewCount: activity.reviewCount,
    verifiedReviewCount: activity.verifiedReviewCount,
    communityScore: communityScore(
      {
        googleRating: activity.googleRating,
        googleRatingCount: activity.googleRatingCount,
        reviewCount: activity.reviewCount,
        reviewRatingSum: activity.reviewRatingSum,
        verifiedReviewCount: activity.verifiedReviewCount,
        verifiedRatingSum: activity.verifiedRatingSum,
      },
      meanRating,
    ),
    openingHours: activity.openingHours?.map(({ day, openMinute, closeMinute }) => ({ day, openMinute, closeMinute })) ?? null,
  };
}

export interface ReviewInput {
  rating: number;
  comment: string;
  tags: ReviewTags;
  /** Where the traveller is while reviewing, to verify the visit. */
  location?: GeoPoint | undefined;
}

/** A review as other travellers read it. */
export interface ReviewListItemDto extends ReviewDto {
  author: string;
}

export interface ReviewResult {
  /** false when the traveller had already reviewed this activity and the review was edited. */
  created: boolean;
  review: ReviewDto;
  /** The activity with its community score recomputed. */
  activity: ActivityDto;
}

function byCommunityScore(left: ActivityDto, right: ActivityDto): number {
  return (
    right.communityScore - left.communityScore ||
    right.googleRatingCount + right.reviewCount - (left.googleRatingCount + left.reviewCount) ||
    left.name.localeCompare(right.name)
  );
}

/** Merges duplicate places (one place can match several interest searches). */
function mergeDuplicatePlaces(places: readonly TaggedPlace[]): TaggedPlace[] {
  const merged = new Map<string, TaggedPlace>();
  for (const place of places) {
    const existing = merged.get(place.placeId);
    merged.set(place.placeId, existing ? { ...existing, foundBy: [...existing.foundBy, ...place.foundBy] } : place);
  }
  return [...merged.values()];
}

/** Whether an activity is a stop on a date in one of the traveller's trips; the Trip Engine answers it. */
export type ScheduledVisitCheck = (userId: string, activityId: Types.ObjectId, date: string) => Promise<boolean>;

/** Activity & Review Service: the cached activity catalogue per city. */
export class ActivityService {
  constructor(
    private readonly placesClient: PlacesClient | null,
    private readonly isScheduledOn: ScheduledVisitCheck,
    private readonly now: () => Date = () => new Date(),
  ) {}

  /** Activities in a city, best community score first, optionally limited to one interest. */
  async listActivities(city: string, interest?: InterestTag): Promise<ActivityDto[]> {
    const cityKey = toCityKey(city);
    const catalogue = await this.ensureCatalogue(cityKey, city);
    const activities = await ActivityModel.find(interest ? { cityKey, interests: interest } : { cityKey });
    return activities.map((activity) => toActivityDto(activity, catalogue.meanRating)).sort(byCommunityScore);
  }

  /**
   * Creates or edits the traveller's review of an activity and returns its updated community score. Two saves of the
   * same review at once cannot both apply: the second sees the first (a duplicate on create, a version clash on edit)
   * and is redone as an edit of it, so the activity's counters stay right.
   */
  async reviewActivity(userId: string, activityId: string, input: ReviewInput, attempt = 1): Promise<ReviewResult> {
    try {
      return await this.saveReview(userId, activityId, input);
    } catch (error) {
      if (attempt < REVIEW_SAVE_ATTEMPTS && (isDuplicateKeyError(error) || error instanceof mongoose.Error.VersionError)) {
        return this.reviewActivity(userId, activityId, input, attempt + 1);
      }
      throw error;
    }
  }

  private async saveReview(userId: string, activityId: string, input: ReviewInput): Promise<ReviewResult> {
    if (!isValidObjectId(activityId) || (await ActivityModel.exists({ _id: activityId })) === null) {
      throw new HttpError(404, 'Activity not found');
    }
    const activityObjectId = new Types.ObjectId(activityId);
    const userObjectId = new Types.ObjectId(userId);

    const existing = await ReviewModel.findOne({ activityId: activityObjectId, userId: userObjectId });
    const { location, ...content } = input;
    // Once verified, a review stays verified when edited.
    const verified = existing?.verified === true || (await this.isVerifiedVisit(userId, activityObjectId, location));
    const counterChanges = tagCounterChanges(existing ? reviewTagsOf(existing) : null, input.tags);
    let review: ReviewDocument;
    if (existing) {
      counterChanges.set('reviewRatingSum', input.rating - existing.rating);
      if (verified) {
        counterChanges.set('verifiedReviewCount', existing.verified ? 0 : 1);
        counterChanges.set('verifiedRatingSum', input.rating - (existing.verified ? existing.rating : 0));
      }
      existing.rating = input.rating;
      existing.comment = input.comment;
      existing.tags = input.tags;
      existing.verified = verified;
      review = await existing.save();
    } else {
      counterChanges.set('reviewCount', 1);
      counterChanges.set('reviewRatingSum', input.rating);
      if (verified) {
        counterChanges.set('verifiedReviewCount', 1);
        counterChanges.set('verifiedRatingSum', input.rating);
      }
      review = await ReviewModel.create({ activityId: activityObjectId, userId: userObjectId, ...content, verified });
    }
    await ActivityModel.updateOne({ _id: activityObjectId }, { $inc: Object.fromEntries(counterChanges) });

    const activity = await ActivityModel.findById(activityObjectId);
    if (!activity) {
      throw new HttpError(404, 'Activity not found');
    }
    const catalogue = await CityCatalogueModel.findOne({ cityKey: activity.cityKey });
    return {
      created: existing === null,
      review: toReviewDto(review),
      activity: toActivityDto(activity, catalogue?.meanRating ?? DEFAULT_CITY_MEAN_RATING),
    };
  }

  // A visit is verified when the traveller is within 150 m of the place on a day it is a stop of one of their trips.
  private async isVerifiedVisit(userId: string, activityId: Types.ObjectId, location: GeoPoint | undefined): Promise<boolean> {
    if (location === undefined) {
      return false;
    }
    const activity = await ActivityModel.findById(activityId, { location: 1 });
    const [lng = 0, lat = 0] = activity?.location.coordinates ?? [];
    if (activity === null || haversineKm(location, { lat, lng }) * METRES_PER_KM > VERIFIED_RADIUS_M) {
      return false;
    }
    return this.isScheduledOn(userId, activityId, this.now().toISOString().slice(0, 10));
  }

  /** An activity's reviews for reading, verified ones first, then newest first. */
  async listReviews(activityId: string): Promise<ReviewListItemDto[]> {
    if (!isValidObjectId(activityId) || (await ActivityModel.exists({ _id: activityId })) === null) {
      throw new HttpError(404, 'Activity not found');
    }
    const reviews = await ReviewModel.find({ activityId: new Types.ObjectId(activityId) })
      .sort({ verified: -1, updatedAt: -1, _id: -1 })
      .limit(REVIEW_LIST_LIMIT);
    const users = await UserModel.find({ _id: { $in: reviews.map((review) => review.userId) } }, { name: 1 });
    const names = new Map(users.map((user) => [user._id.toString(), user.name]));
    return reviews.map((review) => ({ ...toReviewDto(review), author: names.get(review.userId.toString()) ?? FORMER_TRAVELLER }));
  }

  /** Stores places as a city's catalogue. Reviews already left on known places are kept. */
  async importPlaces(city: string, places: readonly TaggedPlace[]): Promise<CityCatalogue> {
    const cityKey = toCityKey(city);
    const uniquePlaces = mergeDuplicatePlaces(places);
    if (uniquePlaces.length > 0) {
      await ActivityModel.bulkWrite(
        uniquePlaces.map((place) => {
          const interests = interestsForPlace(place.types, place.foundBy);
          return {
            updateOne: {
              filter: { placeId: place.placeId },
              update: {
                $set: {
                  cityKey,
                  name: place.name,
                  address: place.address,
                  location: { type: 'Point', coordinates: [place.location.lng, place.location.lat] },
                  interests,
                  durationMinutes: typicalVisitMinutes(interests),
                  googleRating: place.rating,
                  googleRatingCount: place.userRatingCount,
                  openingHours: toOpeningPeriods(place.openingPeriods),
                  priceLevel: place.priceLevel,
                },
              },
              upsert: true,
            },
          };
        }),
      );
    }
    const catalogue = {
      cityKey,
      displayName: city.trim(),
      fetchedAt: this.now(),
      meanRating: cityMeanRating(uniquePlaces.map((place) => place.rating)),
      activityCount: uniquePlaces.length,
    };
    await CityCatalogueModel.updateOne({ cityKey }, { $set: catalogue, $unset: { refreshFailedAt: 1 } }, { upsert: true });
    return catalogue;
  }

  private async ensureCatalogue(cityKey: string, city: string): Promise<CityCatalogue> {
    const cached = await CityCatalogueModel.findOne({ cityKey });
    const now = this.now().getTime();
    // A stale catalogue whose refresh just failed is served as it is for a while, so an outage at Google does not turn
    // every request into another round of searches (NFR 3).
    const retryLater = cached?.refreshFailedAt !== undefined && now - cached.refreshFailedAt.getTime() < REFRESH_RETRY_MS;
    if (cached && (now - cached.fetchedAt.getTime() < CATALOGUE_TTL_MS || retryLater)) {
      return cached;
    }
    if (this.placesClient === null) {
      if (cached) {
        return cached;
      }
      throw new HttpError(503, `No activities are available for ${city.trim()}: Google Places is not configured`);
    }

    let places: TaggedPlace[];
    try {
      places = await this.searchCity(this.placesClient, city.trim());
    } catch (error) {
      if (cached) {
        console.warn('Google Places refresh failed; serving the cached catalogue', error);
        await CityCatalogueModel.updateOne({ cityKey }, { $set: { refreshFailedAt: this.now() } });
        return cached;
      }
      console.error('Google Places search failed', error);
      throw new HttpError(502, 'Could not load activities from Google Places');
    }
    return this.importPlaces(city, places);
  }

  /**
   * One Places text search per interest tag, e.g. "museums and galleries in Vancouver". The searches that work are
   * kept when others fail; only when every one fails is the city's search a failure.
   */
  private async searchCity(placesClient: PlacesClient, city: string): Promise<TaggedPlace[]> {
    const results = await Promise.allSettled(
      INTEREST_TAGS.map(async (tag) => {
        const phrase = SEARCH_PHRASE_BY_TAG.get(tag) ?? tag;
        const places = await placesClient.searchText(`${phrase} in ${city}`);
        return places.map((place) => ({ ...place, foundBy: [tag] }));
      }),
    );
    const found = results.flatMap((result) => (result.status === 'fulfilled' ? [result.value] : []));
    const failures: unknown[] = results.flatMap((result) => (result.status === 'rejected' ? [result.reason as unknown] : []));
    if (found.length === 0) {
      throw failures.at(0);
    }
    if (failures.length > 0) {
      console.warn(`${String(failures.length)} of ${String(results.length)} Google Places searches failed; keeping the rest`, failures.at(0));
    }
    return found.flat();
  }
}
