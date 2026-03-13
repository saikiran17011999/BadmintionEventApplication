/**
 * Create Event Page
 */

import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { eventsApi } from '../services/api';

export default function CreateEvent() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const [formData, setFormData] = useState({
    title: '',
    description: '',
    location: '',
    eventDate: '',
    startTime: '',
    endTime: '',
    maxPlayers: 20,
    numCourts: 2,
    matchType: 'doubles' as 'singles' | 'doubles',
  });

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>
  ) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: name === 'maxPlayers' || name === 'numCourts' ? parseInt(value) : value,
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      const res = await eventsApi.create(formData);
      const event = res.event as { id: string };
      navigate(`/events/${event.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create event');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Create Event</h1>
        <p className="text-gray-600 mt-1">Set up a new badminton event</p>
      </div>

      <form onSubmit={handleSubmit} className="card p-6 space-y-6">
        {error && (
          <div className="p-3 rounded-lg bg-red-50 text-red-700 text-sm">
            {error}
          </div>
        )}

        {/* Basic Info */}
        <div>
          <label htmlFor="title" className="label">
            Event Title *
          </label>
          <input
            id="title"
            name="title"
            type="text"
            value={formData.title}
            onChange={handleChange}
            className="input"
            placeholder="Friday Night Doubles"
            required
          />
        </div>

        <div>
          <label htmlFor="description" className="label">
            Description
          </label>
          <textarea
            id="description"
            name="description"
            value={formData.description}
            onChange={handleChange}
            className="input min-h-[100px]"
            placeholder="Tell players what to expect..."
          />
        </div>

        <div>
          <label htmlFor="location" className="label">
            Location
          </label>
          <input
            id="location"
            name="location"
            type="text"
            value={formData.location}
            onChange={handleChange}
            className="input"
            placeholder="Sports Center, Main Hall"
          />
        </div>

        {/* Date and Time */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label htmlFor="eventDate" className="label">
              Date *
            </label>
            <input
              id="eventDate"
              name="eventDate"
              type="date"
              value={formData.eventDate}
              onChange={handleChange}
              className="input"
              required
            />
          </div>
          <div>
            <label htmlFor="startTime" className="label">
              Start Time *
            </label>
            <input
              id="startTime"
              name="startTime"
              type="time"
              value={formData.startTime}
              onChange={handleChange}
              className="input"
              required
            />
          </div>
          <div>
            <label htmlFor="endTime" className="label">
              End Time
            </label>
            <input
              id="endTime"
              name="endTime"
              type="time"
              value={formData.endTime}
              onChange={handleChange}
              className="input"
            />
          </div>
        </div>

        {/* Event Settings */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label htmlFor="matchType" className="label">
              Game Type
            </label>
            <select
              id="matchType"
              name="matchType"
              value={formData.matchType}
              onChange={handleChange}
              className="input"
            >
              <option value="doubles">Doubles</option>
              <option value="singles">Singles</option>
            </select>
          </div>
          <div>
            <label htmlFor="numCourts" className="label">
              Number of Courts
            </label>
            <input
              id="numCourts"
              name="numCourts"
              type="number"
              min="1"
              max="20"
              value={formData.numCourts}
              onChange={handleChange}
              className="input"
            />
          </div>
          <div>
            <label htmlFor="maxPlayers" className="label">
              Max Players
            </label>
            <input
              id="maxPlayers"
              name="maxPlayers"
              type="number"
              min="4"
              max="100"
              value={formData.maxPlayers}
              onChange={handleChange}
              className="input"
            />
          </div>
        </div>

        {/* Submit */}
        <div className="flex justify-end space-x-3 pt-4 border-t border-gray-200">
          <button
            type="button"
            onClick={() => navigate(-1)}
            className="btn-secondary"
          >
            Cancel
          </button>
          <button type="submit" disabled={loading} className="btn-primary">
            {loading ? 'Creating...' : 'Create Event'}
          </button>
        </div>
      </form>
    </div>
  );
}
