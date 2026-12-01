import jwt from 'jsonwebtoken';
import { Types, isValidObjectId } from 'mongoose';

import { HttpError } from '../middleware/errorHandler';
import { escapePattern } from '../shared/mongo';
import { type GoogleTokenVerifier, GoogleUnavailableError } from './googleTokenVerifier';
import { type ProfileUpdate, type UserDocument, UserModel, type UserProfile, toUserProfile } from './userModel';

const SESSION_LIFETIME = '7d';

export interface SignInResult {
  token: string;
  user: UserProfile;
}

/** The user with this id, or null if there is none. */
export async function findUser(userId: string | Types.ObjectId): Promise<UserDocument | null> {
  return UserModel.findById(userId);
}

/** The user's name, or null if there is no such user. */
export async function findUserName(userId: string | Types.ObjectId): Promise<string | null> {
  const user = await UserModel.findById(userId, { name: 1 });
  return user?.name ?? null;
}

/** The names of the users with these ids, by id; ids with no user are left out. */
export async function userNames(userIds: readonly Types.ObjectId[]): Promise<Map<string, string>> {
  const users = await UserModel.find({ _id: { $in: userIds } }, { name: 1 });
  return new Map(users.map((user) => [user._id.toString(), user.name]));
}

/** The users with these ids, by name. */
export async function findUsers(userIds: readonly Types.ObjectId[]): Promise<UserDocument[]> {
  return UserModel.find({ _id: { $in: userIds } }).sort({ name: 1, _id: 1 });
}

/** Up to `limit` users other than `exceptId` whose name contains the text, or whose email is exactly it, by name. */
export async function searchUsers(exceptId: string, text: string, limit: number): Promise<UserDocument[]> {
  return UserModel.find({
    _id: { $ne: new Types.ObjectId(exceptId) },
    $or: [{ name: { $regex: escapePattern(text), $options: 'i' } }, { email: text.toLowerCase() }],
  })
    .sort({ name: 1, _id: 1 })
    .limit(limit);
}

/** Ids of the private accounts, other than these users'. */
export async function privateUserIds(exceptIds: readonly Types.ObjectId[]): Promise<Types.ObjectId[]> {
  const users = await UserModel.find({ isPrivate: true, _id: { $nin: exceptIds } }, { _id: 1 });
  return users.map((user) => user._id);
}

/** Makes the account private (details and posts for friends only) or public; null if there is no such user. */
export async function setUserPrivacy(userId: string, isPrivate: boolean): Promise<UserDocument | null> {
  return UserModel.findByIdAndUpdate(userId, { $set: { isPrivate } }, { new: true });
}

/** Auth & Profile Service: exchanges Google ID tokens for TimeTravel sessions and serves profiles. */
export class AuthService {
  constructor(
    private readonly verifyGoogleToken: GoogleTokenVerifier,
    private readonly jwtSecret: string,
  ) {}

  /** Verifies the Google ID token, creates or updates the user, and issues a session token. */
  async signInWithGoogle(idToken: string): Promise<SignInResult> {
    let identity;
    try {
      identity = await this.verifyGoogleToken(idToken);
    } catch (error) {
      if (error instanceof GoogleUnavailableError) {
        console.error('Google sign-in is unavailable', error);
        throw new HttpError(503, 'Google sign-in is unavailable right now; please try again later');
      }
      throw new HttpError(401, 'Invalid Google ID token');
    }

    const user = await UserModel.findOneAndUpdate(
      { googleId: identity.googleId },
      { $set: { email: identity.email, name: identity.name } },
      { upsert: true, new: true, runValidators: true },
    );
    return { token: this.createSessionToken(user._id.toString()), user: toUserProfile(user) };
  }

  createSessionToken(userId: string): string {
    return jwt.sign({}, this.jwtSecret, { subject: userId, expiresIn: SESSION_LIFETIME });
  }

  /** Returns the user id a session token was issued for, or throws a 401 HttpError. */
  verifySessionToken(token: string): string {
    let subject: string | undefined;
    try {
      const payload = jwt.verify(token, this.jwtSecret);
      subject = typeof payload === 'string' ? undefined : payload.sub;
    } catch {
      throw new HttpError(401, 'Invalid or expired session token');
    }
    if (subject === undefined || !isValidObjectId(subject)) {
      throw new HttpError(401, 'Invalid or expired session token');
    }
    return subject;
  }

  async getProfile(userId: string): Promise<UserProfile> {
    const user = await UserModel.findById(userId);
    if (!user) {
      throw new HttpError(404, 'User not found');
    }
    return toUserProfile(user);
  }

  /** Sets the traveller's home city and/or interest tags; fields left out are unchanged. */
  async updateProfile(userId: string, update: ProfileUpdate): Promise<UserProfile> {
    const changes: ProfileUpdate = {};
    if (update.homeCity !== undefined) {
      changes.homeCity = update.homeCity;
    }
    if (update.interests !== undefined) {
      changes.interests = [...new Set(update.interests)];
    }
    const user = await UserModel.findByIdAndUpdate(userId, { $set: changes }, { new: true, runValidators: true });
    if (!user) {
      throw new HttpError(404, 'User not found');
    }
    return toUserProfile(user);
  }
}
