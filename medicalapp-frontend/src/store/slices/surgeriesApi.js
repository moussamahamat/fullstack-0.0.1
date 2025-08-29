import { createApi } from '@reduxjs/toolkit/query/react';
import { makeAuthorizedBaseQueryWithReauth, API_BASE } from '../baseQuery';

export const surgeriesApi = createApi({
  reducerPath: 'surgeriesApi',
  baseQuery: makeAuthorizedBaseQueryWithReauth(API_BASE),
  tagTypes: ['Surgeries'],
  endpoints: (builder) => ({
    getSurgeries: builder.query({
      query: () => 'surgeries/',
      providesTags: ['Surgeries'],
      transformResponse: (response) => {
        // Ensure all surgery records have an items array
        return Array.isArray(response) ? response.map(surgery => ({
          ...surgery,
          items: surgery.items || []
        })) : response;
      },
    }),
    getSurgery: builder.query({
      query: (id) => `surgeries/${id}/`,
      providesTags: (result, error, id) => [{ type: 'Surgeries', id }],
      transformResponse: (response) => ({
        ...response,
        items: response.items || []
      }),
    }),
    createSurgery: builder.mutation({
      query: (newSurgery) => ({
        url: 'surgeries/',
        method: 'POST',
        body: newSurgery,
      }),
      invalidatesTags: ['Surgeries'],
    }),
    updateSurgery: builder.mutation({
      query: ({ id, ...updatedData }) => ({
        url: `surgeries/${id}/`,
        method: 'PUT',
        body: updatedData,
      }),
      invalidatesTags: (result, error, { id }) => [{ type: 'Surgeries', id }],
    }),
    deleteSurgery: builder.mutation({
      query: (id) => ({
        url: `surgeries/${id}/`,
        method: 'DELETE',
      }),
      invalidatesTags: (result, error, id) => [{ type: 'Surgeries', id }],
    }),
  }),
});

export const {
  useGetSurgeriesQuery,
  useGetSurgeryQuery,
  useCreateSurgeryMutation,
  useUpdateSurgeryMutation,
  useDeleteSurgeryMutation,
} = surgeriesApi;
