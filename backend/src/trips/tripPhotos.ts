import { Types, isValidObjectId } from 'mongoose';

import { UserModel } from '../auth/userModel';
import { HttpError } from '../middleware/errorHandler';
import { type TripPhotoDocument, TripPhotoModel } from './tripPhotoModel';
import type { TripService } from './tripService';

/** The image types a photo may have. */
export const PHOTO_TYPES = ['image/jpeg', 'image/png'];
/** The app shrinks photos well below this before sending them. */
export const MAX_PHOTO_BYTES = 2 * 1024 * 1024;
export const MAX_PHOTOS_PER_TRIP = 50;

const FORMER_TRAVELLER = 'Former traveller';

/** A photo as the app lists it; the image itself is fetched on its own. */
export interface TripPhotoDto {
  id: string;
  tripId: string;
  addedBy: { id: string; name: string };
  /** True when the caller added it, so they may remove it. */
  mine: boolean;
  createdAt: string;
}

/** A photo's image. */
export interface PhotoImage {
  contentType: string;
  data: Buffer;
}

function toDto(photo: TripPhotoDocument, userId: string, names: ReadonlyMap<string, string>): TripPhotoDto {
  const addedBy = photo.userId.toString();
  return {
    id: photo._id.toString(),
    tripId: photo.tripId.toString(),
    addedBy: { id: addedBy, name: names.get(addedBy) ?? FORMER_TRAVELLER },
    mine: addedBy === userId,
    createdAt: photo.createdAt.toISOString(),
  };
}

/** Trip photos: the travellers who can see a trip add photos to it and see each other's; each removes only their own. */
export class TripPhotoService {
  constructor(private readonly tripService: TripService) {}

  /** Adds a photo to a trip the traveller can see (404 otherwise), up to 50 per trip. */
  async addPhoto(userId: string, tripId: string, image: PhotoImage): Promise<TripPhotoDto> {
    const trip = await this.tripService.getTrip(userId, tripId);
    if ((await TripPhotoModel.countDocuments({ tripId: trip.id })) >= MAX_PHOTOS_PER_TRIP) {
      throw new HttpError(409, `A trip can have at most ${String(MAX_PHOTOS_PER_TRIP)} photos`);
    }
    const photo = await TripPhotoModel.create({ tripId: new Types.ObjectId(trip.id), userId: new Types.ObjectId(userId), ...image });
    const user = await UserModel.findById(userId, { name: 1 });
    return toDto(photo, userId, new Map([[userId, user?.name ?? FORMER_TRAVELLER]]));
  }

  /** The trip's photos, newest first, without their images. */
  async listPhotos(userId: string, tripId: string): Promise<TripPhotoDto[]> {
    const trip = await this.tripService.getTrip(userId, tripId);
    const photos = await TripPhotoModel.find({ tripId: trip.id }, { data: 0 }).sort({ createdAt: -1, _id: -1 });
    const users = await UserModel.find({ _id: { $in: photos.map((photo) => photo.userId) } }, { name: 1 });
    const names = new Map(users.map((user) => [user._id.toString(), user.name]));
    return photos.map((photo) => toDto(photo, userId, names));
  }

  /** One photo's image, for a traveller who can see its trip. */
  async photoImage(userId: string, tripId: string, photoId: string): Promise<PhotoImage> {
    const photo = await this.findPhoto(userId, tripId, photoId);
    return { contentType: photo.contentType, data: photo.data };
  }

  /** Removes a photo; only the traveller who added it may (403 otherwise). */
  async removePhoto(userId: string, tripId: string, photoId: string): Promise<void> {
    const photo = await this.findPhoto(userId, tripId, photoId);
    if (photo.userId.toString() !== userId) {
      throw new HttpError(403, 'Only the traveller who added this photo can remove it');
    }
    await TripPhotoModel.deleteOne({ _id: photo._id });
  }

  private async findPhoto(userId: string, tripId: string, photoId: string): Promise<TripPhotoDocument> {
    const trip = await this.tripService.getTrip(userId, tripId);
    const photo = isValidObjectId(photoId) ? await TripPhotoModel.findOne({ _id: photoId, tripId: trip.id }) : null;
    if (photo === null) {
      throw new HttpError(404, 'Photo not found');
    }
    return photo;
  }
}
