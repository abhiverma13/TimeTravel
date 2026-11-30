import type { Types } from 'mongoose';

import type { GroupTrips } from '../groups/groupService';
import { TripModel } from './tripModel';

/** A group's trips, for the Group Service: their ids when members leave, and deleting them with the group. */
export const groupTrips: GroupTrips = {
  async idsOf(groupId: Types.ObjectId): Promise<string[]> {
    const trips = await TripModel.find({ groupId }, { _id: 1 });
    return trips.map((trip) => trip._id.toString());
  },
  async deleteAll(groupId: Types.ObjectId): Promise<void> {
    await TripModel.deleteMany({ groupId });
  },
};
