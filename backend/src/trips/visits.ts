import { Types } from 'mongoose';

import type { ScheduledVisitCheck } from '../activities/activityService';
import type { GroupService } from '../groups/groupService';
import { TripModel } from './tripModel';

/**
 * For the Activity Service: whether the activity is a stop on `date` of a trip the traveller may see, their own or one
 * of their groups'. The Group Service says which groups they are in.
 */
export function scheduledVisitCheck(groupService: GroupService): ScheduledVisitCheck {
  return async (userId, activityId, date) => {
    const groupIds = await groupService.memberGroupIds(userId);
    const trips = await TripModel.countDocuments({
      $or: [{ userId: new Types.ObjectId(userId), groupId: null }, { groupId: { $in: groupIds } }],
      days: { $elemMatch: { date, 'stops.activityId': activityId } },
    });
    return trips > 0;
  };
}
