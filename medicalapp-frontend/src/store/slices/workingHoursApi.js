import { createApi } from '@reduxjs/toolkit/query/react';
import { makeAuthorizedBaseQueryWithReauth, API_BASE } from '../baseQuery';

export const workingHoursApi = createApi({
  reducerPath: 'workingHoursApi',
  baseQuery: makeAuthorizedBaseQueryWithReauth(API_BASE),
  tagTypes: ['WorkingHours', 'WorkingHoursItems'],
  endpoints: (builder) => ({
    // Working Hours endpoints
    getWorkingHours: builder.query({
      query: (params = {}) => ({
        url: 'working-hours/',
        params,
      }),
      providesTags: ['WorkingHours'],
    }),

    getWorkingHour: builder.query({
      query: (id) => `working-hours/${id}/`,
      providesTags: (result, error, id) => [
        { type: 'WorkingHours', id },
        { type: 'WorkingHoursItems', id: `working-hours-${id}` },
      ],
    }),

    createWorkingHour: builder.mutation({
      query: (newRecord) => {
        console.log('Creating working hours with data:', JSON.stringify(newRecord, null, 2));
        return {
          url: 'working-hours/',
          method: 'POST',
          body: newRecord,
        };
      },
      invalidatesTags: ['WorkingHours'],
    }),

    updateWorkingHour: builder.mutation({
      query: ({ id, ...updatedData }) => ({
        url: `working-hours/${id}/`,
        method: 'PUT',
        body: updatedData,
      }),
      invalidatesTags: (result, error, { id }) => [
        { type: 'WorkingHours', id },
        { type: 'WorkingHoursItems', id: `working-hours-${id}` },
      ],
    }),

    deleteWorkingHour: builder.mutation({
      query: (id) => {
        // Ensure we have a valid ID
        const workingHoursId = typeof id === 'object' ? id.id : id;
        if (!workingHoursId) {
          throw new Error('No working hours ID provided for deletion');
        }
        return {
          url: `working-hours/${workingHoursId}/`,
          method: 'DELETE',
        };
      },
      invalidatesTags: ['WorkingHours', 'WorkingHoursItems'],
    }),

    // Working Hours Items endpoints
    getWorkingHoursItems: builder.query({
      query: (params = {}) => ({
        url: 'working-hours/items/',
        params,
      }),
      providesTags: (result) =>
        result
          ? [
              ...result.map(({ id }) => ({ type: 'WorkingHoursItems', id })),
              { type: 'WorkingHoursItems', id: 'LIST' },
            ]
          : [{ type: 'WorkingHoursItems', id: 'LIST' }],
    }),

    getWorkingHourItem: builder.query({
      query: (id) => `working-hours/items/${id}/`,
      providesTags: (result, error, id) => [{ type: 'WorkingHoursItems', id }],
    }),

    createWorkingHourItem: builder.mutation({
      query: (newItem) => ({
        url: 'working-hours/items/',
        method: 'POST',
        body: newItem,
      }),
      invalidatesTags: (result) => [
        { type: 'WorkingHours', id: result?.working_hours },
        { type: 'WorkingHoursItems', id: 'LIST' },
      ],
    }),

    updateWorkingHourItem: builder.mutation({
      query: ({ id, ...updatedItem }) => ({
        url: `working-hours/items/${id}/`,
        method: 'PUT',
        body: updatedItem,
      }),
      invalidatesTags: (result, error, id) => [
        { type: 'WorkingHoursItems', id },
        { type: 'WorkingHours', id: result?.working_hours },
      ],
    }),

    deleteWorkingHourItem: builder.mutation({
      query: (id) => ({
        url: `working-hours/items/${id}/`,
        method: 'DELETE',
      }),
      invalidatesTags: (result, error, id) => [
        { type: 'WorkingHoursItems', id },
        { type: 'WorkingHours', id: result?.working_hours },
      ],
    }),

    // Bulk operations
    bulkUpdateWorkingHoursItems: builder.mutation({
      query: ({ workingHoursId, items }) => ({
        url: 'working-hours/bulk-update-items/',
        method: 'POST',
        body: { working_hours: workingHoursId, items },
      }),
      invalidatesTags: (result, error, { workingHoursId }) => [
        { type: 'WorkingHoursItems', id: `working-hours-${workingHoursId}` },
        { type: 'WorkingHours', id: workingHoursId },
      ],
    }),
  }),
  overrideExisting: false,
});

export const {
  // Working Hours
  useGetWorkingHoursQuery,
  useGetWorkingHourQuery,
  useCreateWorkingHourMutation,
  useUpdateWorkingHourMutation,
  useDeleteWorkingHourMutation,
  
  // Working Hours Items
  useGetWorkingHoursItemsQuery,
  useGetWorkingHourItemQuery,
  useCreateWorkingHourItemMutation,
  useUpdateWorkingHourItemMutation,
  useDeleteWorkingHourItemMutation,
  
  // Bulk operations
  useBulkUpdateWorkingHoursItemsMutation,
} = workingHoursApi;
