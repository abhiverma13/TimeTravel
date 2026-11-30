import { type HydratedDocument, Schema, type Types, model } from 'mongoose';

/** A photo a traveller added to a trip. Only the trip's travellers see it, and it never goes on the feed. */
export interface TripPhoto {
  tripId: Types.ObjectId;
  /** Who added it; only they may remove it. */
  userId: Types.ObjectId;
  contentType: string;
  data: Buffer;
  createdAt: Date;
}

const tripPhotoSchema = new Schema<TripPhoto>(
  {
    tripId: { type: Schema.Types.ObjectId, required: true, index: true },
    userId: { type: Schema.Types.ObjectId, required: true },
    contentType: { type: String, required: true },
    data: { type: Buffer, required: true },
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);

export type TripPhotoDocument = HydratedDocument<TripPhoto>;
export const TripPhotoModel = model<TripPhoto>('TripPhoto', tripPhotoSchema);
