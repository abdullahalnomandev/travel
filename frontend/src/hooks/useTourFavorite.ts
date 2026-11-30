import { useMemo } from 'react';
import { toast } from 'react-toastify';
import { useAuthToken } from '@/hooks/useAuthToken';
import {
  useGetFavoriteToursQuery,
  useAddFavoriteTourMutation,
  useRemoveFavoriteTourMutation,
} from '@/redux/fetures/tours/publicToursApi';
import { getApiErrorMessage } from '@/utils/apiError';

export type TourFavoriteToastMessages = {
  loginRequired?: string;
  added?: string;
  removed?: string;
  updateFailed?: string;
};

export function useTourFavorite(
  tourId: string | undefined,
  messages?: TourFavoriteToastMessages,
) {
  const { token } = useAuthToken();
  const { data: favorites = [] } = useGetFavoriteToursQuery(undefined, { skip: !token });
  const [addFavorite, { isLoading: isAdding }] = useAddFavoriteTourMutation();
  const [removeFavorite, { isLoading: isRemoving }] = useRemoveFavoriteTourMutation();

  const favoriteIds = useMemo(
    () => new Set(favorites.map((tour) => String(tour.id))),
    [favorites],
  );

  const isFavorited = tourId ? favoriteIds.has(String(tourId)) : false;

  const toggleFavorite = async () => {
    if (!token) {
      toast.info(
        messages?.loginRequired ?? 'Please sign in to save tours to your favorites.',
      );
      return;
    }

    if (!tourId) return;

    try {
      if (isFavorited) {
        await removeFavorite(tourId).unwrap();
        toast.success(messages?.removed ?? 'Removed from favorites.');
      } else {
        await addFavorite(tourId).unwrap();
        toast.success(messages?.added ?? 'Added to favorites.');
      }
    } catch (err) {
      toast.error(
        getApiErrorMessage(err, messages?.updateFailed ?? 'Failed to update favorites.'),
      );
    }
  };

  return {
    isFavorited,
    toggleFavorite,
    isLoggedIn: Boolean(token),
    isUpdating: isAdding || isRemoving,
  };
}
