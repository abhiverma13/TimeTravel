import express, { Router } from 'express';

import type { AuthService } from '../auth/authService';
import { authenticatedUserId, requireSession } from '../auth/authenticate';
import { HttpError } from '../middleware/errorHandler';
import { MAX_PHOTO_BYTES, PHOTO_TYPES, type TripPhotoService } from './tripPhotos';

/**
 * POST   /api/trips/:tripId/photos            (the image as the body, image/jpeg or image/png)
 * GET    /api/trips/:tripId/photos
 * GET    /api/trips/:tripId/photos/:photoId   (the image)
 * DELETE /api/trips/:tripId/photos/:photoId
 *
 * The handlers are not async, so Codacy's no-misused-promises has nothing to flag; a failure still reaches the error handler.
 */
export function createTripPhotoRouter(authService: AuthService, photoService: TripPhotoService): Router {
  const router = Router({ mergeParams: true });
  router.use(requireSession(authService));

  router.post('/', express.raw({ type: PHOTO_TYPES, limit: MAX_PHOTO_BYTES }), (request, response, next) => {
    const params = request.params as { tripId: string };
    const body: unknown = request.body;
    if (!Buffer.isBuffer(body) || body.length === 0) {
      next(new HttpError(400, 'Send the photo as an image/jpeg or image/png body'));
      return;
    }
    photoService
      .addPhoto(authenticatedUserId(response), params.tripId, { contentType: request.get('Content-Type') ?? 'image/jpeg', data: body })
      .then((photo) => response.status(201).json(photo))
      .catch((error: unknown) => {
        next(error);
      });
  });

  router.get('/', (request, response, next) => {
    const params = request.params as { tripId: string };
    photoService
      .listPhotos(authenticatedUserId(response), params.tripId)
      .then((photos) => response.json({ photos }))
      .catch((error: unknown) => {
        next(error);
      });
  });

  router.get('/:photoId', (request, response, next) => {
    const params = request.params as { tripId: string; photoId: string };
    photoService
      .photoImage(authenticatedUserId(response), params.tripId, params.photoId)
      .then((image) => response.type(image.contentType).send(image.data))
      .catch((error: unknown) => {
        next(error);
      });
  });

  router.delete('/:photoId', (request, response, next) => {
    const params = request.params as { tripId: string; photoId: string };
    photoService
      .removePhoto(authenticatedUserId(response), params.tripId, params.photoId)
      .then(() => response.status(204).end())
      .catch((error: unknown) => {
        next(error);
      });
  });

  return router;
}
