import React, { useState } from 'react';
import { Building2, Calendar, Copy, Edit, Plus, Save, Trash2, X } from 'lucide-react';
import { useDatabase } from '../../context/DatabaseContext';
import { Show, ShowStatus, AgePolicy, Venue } from '../../types/database';

export const AdminShowsPage: React.FC = () => {
  const { shows, cities, venues, addShow, updateShow, deleteShow, addVenue, updateVenue, deleteVenue } = useDatabase();
  const [activeTab, setActiveTab] = useState<'shows' | 'venues'>('shows');
  const [editingShow, setEditingShow] = useState<Partial<Show> | null>(null);
  const [isCreating, setIsCreating] = useState(false);
  const [validationError, setValidationError] = useState('');

  // Venue editor state
  const [editingVenue, setEditingVenue] = useState<Partial<Venue> | null>(null);
  const [isCreatingVenue, setIsCreatingVenue] = useState(false);

  const handleStartCreate = () => {
    setEditingShow({
      cityId: cities[0]?.id || '',
      venueId: venues[0]?.id || '',
      date: new Date().toISOString().split('T')[0],
      doorsTime: '7:00 PM',
      showTime: '8:00 PM',
      timeZone: 'Europe/Zurich',
      agePolicy: 'all_ages',
      status: 'on_sale',
      officialTicketUrl: '',
      ticketVendorName: 'Ticketcorner / Official Box Office',
      priceLabel: 'CHF 36 Advance',
      priceSource: 'Official Ticketing',
      priceVerifiedOn: new Date().toISOString().split('T')[0],
      opener: '',
      publicNotice: '',
    });
    setIsCreating(true);
    setValidationError('');
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingShow?.cityId || !editingShow?.venueId || !editingShow?.date || !editingShow?.agePolicy) {
      setValidationError('City, Venue, Date, and Age Policy are mandatory fields.');
      return;
    }

    if (isCreating) {
      await addShow(editingShow as Omit<Show, 'id'>);
    } else if (editingShow.id) {
      await updateShow(editingShow.id, editingShow);
    }

    setEditingShow(null);
    setIsCreating(false);
  };

  const handleDuplicate = (show: Show) => {
    const { id, ...rest } = show;
    setEditingShow({
      ...rest,
      date: new Date().toISOString().split('T')[0],
    });
    setIsCreating(true);
  };

  const handleStartCreateVenue = () => {
    setIsCreatingVenue(true);
    setEditingVenue({
      name: '',
      cityId: cities[0]?.id || '',
      address: '',
      website: '',
      capacityRange: '300 - 1,200',
      timeZone: 'Europe/Zurich',
    });
  };

  const handleSaveVenue = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingVenue?.name || !editingVenue?.cityId) return;
    if (isCreatingVenue) {
      await addVenue({
        name: editingVenue.name,
        cityId: editingVenue.cityId,
        address: editingVenue.address || '',
        website: editingVenue.website || '',
        capacityRange: editingVenue.capacityRange || '',
        timeZone: editingVenue.timeZone || 'Europe/Zurich',
      });
    } else if (editingVenue.id) {
      const { id, ...rest } = editingVenue;
      await updateVenue(id, rest);
    }
    setEditingVenue(null);
    setIsCreatingVenue(false);
  };

  return (
    <div className="space-y-6 max-w-5xl">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#2A2E3D] pb-4">
        <div>
          <h1 className="text-xl font-bold text-white">Tour Dates, Pricing &amp; Venues Manager</h1>
          <p className="text-xs text-gray-400 mt-0.5">
            Single source of truth for tour routing, ticket vendors, venues, and price verifications.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setActiveTab('shows')}
            className={`px-3.5 py-2 text-xs font-bold rounded-md flex items-center gap-1.5 transition-colors ${
              activeTab === 'shows'
                ? 'bg-amber-500 text-black'
                : 'bg-[#14161D] text-gray-300 border border-[#2A2E3D] hover:text-white'
            }`}
          >
            <Calendar className="w-3.5 h-3.5" />
            <span>Shows ({shows.length})</span>
          </button>
          <button
            onClick={() => setActiveTab('venues')}
            className={`px-3.5 py-2 text-xs font-bold rounded-md flex items-center gap-1.5 transition-colors ${
              activeTab === 'venues'
                ? 'bg-amber-500 text-black'
                : 'bg-[#14161D] text-gray-300 border border-[#2A2E3D] hover:text-white'
            }`}
          >
            <Building2 className="w-3.5 h-3.5" />
            <span>Venues ({venues.length})</span>
          </button>
        </div>
      </div>

      {activeTab === 'shows' ? (
        <>
          <div className="flex justify-end">
            {!editingShow && (
              <button
                onClick={handleStartCreate}
                className="px-4 py-2 text-xs font-bold rounded-md bg-amber-500 text-black hover:bg-amber-400 transition-colors flex items-center space-x-1.5 shadow-sm"
              >
                <Plus className="w-4 h-4" />
                <span>Add Show</span>
              </button>
            )}
          </div>

          {editingShow && (
            <div className="p-6 rounded-xl border border-amber-500/40 bg-[#14161D] space-y-4">
              <div className="flex justify-between items-center border-b border-[#2A2E3D] pb-3">
                <h2 className="text-sm font-bold text-white uppercase tracking-wider">
                  {isCreating ? 'Schedule New Concert Date' : 'Edit Concert Date'}
                </h2>
                <button
                  onClick={() => {
                    setEditingShow(null);
                    setIsCreating(false);
                  }}
                  className="text-gray-400 hover:text-white"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {validationError && (
                <div className="p-3 rounded bg-red-500/10 border border-red-500/30 text-xs text-red-400">
                  {validationError}
                </div>
              )}

              <form onSubmit={handleSave} className="space-y-4 text-xs">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="space-y-1">
                    <label className="text-gray-400">Select City Hub *</label>
                    <select
                      required
                      value={editingShow.cityId || ''}
                      onChange={(e) => setEditingShow({ ...editingShow, cityId: e.target.value })}
                      className="w-full px-3 py-2 rounded bg-[#1F222E] border border-[#2A2E3D] text-white focus:outline-none focus:border-amber-500"
                    >
                      {cities.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name}, {c.state}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="space-y-1">
                    <label className="text-gray-400">Select Venue *</label>
                    <select
                      required
                      value={editingShow.venueId || ''}
                      onChange={(e) => setEditingShow({ ...editingShow, venueId: e.target.value })}
                      className="w-full px-3 py-2 rounded bg-[#1F222E] border border-[#2A2E3D] text-white focus:outline-none focus:border-amber-500"
                    >
                      {venues.map((v) => (
                        <option key={v.id} value={v.id}>
                          {v.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="space-y-1">
                    <label className="text-gray-400">Concert Date *</label>
                    <input
                      type="date"
                      required
                      value={editingShow.date || ''}
                      onChange={(e) => setEditingShow({ ...editingShow, date: e.target.value })}
                      className="w-full px-3 py-2 rounded bg-[#1F222E] border border-[#2A2E3D] text-white focus:outline-none focus:border-amber-500"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-gray-400">Doors Time</label>
                    <input
                      type="text"
                      value={editingShow.doorsTime || ''}
                      onChange={(e) => setEditingShow({ ...editingShow, doorsTime: e.target.value })}
                      placeholder="e.g. 7:00 PM"
                      className="w-full px-3 py-2 rounded bg-[#1F222E] border border-[#2A2E3D] text-white focus:outline-none focus:border-amber-500"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-gray-400">Showtime *</label>
                    <input
                      type="text"
                      required
                      value={editingShow.showTime || ''}
                      onChange={(e) => setEditingShow({ ...editingShow, showTime: e.target.value })}
                      placeholder="e.g. 8:00 PM"
                      className="w-full px-3 py-2 rounded bg-[#1F222E] border border-[#2A2E3D] text-white focus:outline-none focus:border-amber-500"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-gray-400">Age Policy *</label>
                    <select
                      value={editingShow.agePolicy || 'all_ages'}
                      onChange={(e) => setEditingShow({ ...editingShow, agePolicy: e.target.value as AgePolicy })}
                      className="w-full px-3 py-2 rounded bg-[#1F222E] border border-[#2A2E3D] text-white focus:outline-none focus:border-amber-500"
                    >
                      <option value="all_ages">All Ages</option>
                      <option value="18_plus">18+ Only</option>
                      <option value="21_plus">21+ Only</option>
                    </select>
                  </div>

                  <div className="space-y-1">
                    <label className="text-gray-400">Show Status</label>
                    <select
                      value={editingShow.status || 'on_sale'}
                      onChange={(e) => setEditingShow({ ...editingShow, status: e.target.value as ShowStatus })}
                      className="w-full px-3 py-2 rounded bg-[#1F222E] border border-[#2A2E3D] text-white focus:outline-none focus:border-amber-500"
                    >
                      <option value="on_sale">On Sale</option>
                      <option value="low_tickets">Low Tickets</option>
                      <option value="sold_out">Sold Out</option>
                      <option value="cancelled">Cancelled</option>
                      <option value="postponed">Postponed</option>
                      <option value="past">Past</option>
                    </select>
                  </div>

                  <div className="space-y-1">
                    <label className="text-gray-400">Official Ticket URL (Outbound)</label>
                    <input
                      type="url"
                      value={editingShow.officialTicketUrl || ''}
                      onChange={(e) => setEditingShow({ ...editingShow, officialTicketUrl: e.target.value })}
                      placeholder="https://www.adelbodenlive.ch"
                      className="w-full px-3 py-2 rounded bg-[#1F222E] border border-[#2A2E3D] text-white focus:outline-none focus:border-amber-500"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-gray-400">Ticketing Vendor Name</label>
                    <input
                      type="text"
                      value={editingShow.ticketVendorName || ''}
                      onChange={(e) => setEditingShow({ ...editingShow, ticketVendorName: e.target.value })}
                      placeholder="e.g. Ticketcorner / Official Box Office"
                      className="w-full px-3 py-2 rounded bg-[#1F222E] border border-[#2A2E3D] text-white focus:outline-none focus:border-amber-500"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-gray-400">Price Label (e.g. CHF 36 Advance)</label>
                    <input
                      type="text"
                      value={editingShow.priceLabel || ''}
                      onChange={(e) => setEditingShow({ ...editingShow, priceLabel: e.target.value })}
                      className="w-full px-3 py-2 rounded bg-[#1F222E] border border-[#2A2E3D] text-white focus:outline-none focus:border-amber-500"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-gray-400">Price Source (Vendor Name)</label>
                    <input
                      type="text"
                      value={editingShow.priceSource || ''}
                      onChange={(e) => setEditingShow({ ...editingShow, priceSource: e.target.value })}
                      className="w-full px-3 py-2 rounded bg-[#1F222E] border border-[#2A2E3D] text-white focus:outline-none focus:border-amber-500"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-gray-400">Price Verified Date (Must be within 14 days)</label>
                    <input
                      type="date"
                      value={editingShow.priceVerifiedOn || ''}
                      onChange={(e) => setEditingShow({ ...editingShow, priceVerifiedOn: e.target.value })}
                      className="w-full px-3 py-2 rounded bg-[#1F222E] border border-[#2A2E3D] text-white focus:outline-none focus:border-amber-500"
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="text-gray-400">Public Notice / Reason (Required if Cancelled or Postponed)</label>
                  <input
                    type="text"
                    value={editingShow.publicNotice || ''}
                    onChange={(e) => setEditingShow({ ...editingShow, publicNotice: e.target.value })}
                    placeholder="e.g. Rescheduled due to severe weather. All original tickets honored."
                    className="w-full px-3 py-2 rounded bg-[#1F222E] border border-[#2A2E3D] text-white focus:outline-none focus:border-amber-500"
                  />
                </div>

                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => {
                      setEditingShow(null);
                      setIsCreating(false);
                    }}
                    className="px-4 py-2 rounded border border-[#2A2E3D] text-gray-400 hover:text-white"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2 rounded bg-amber-500 text-black font-bold hover:bg-amber-400 flex items-center space-x-1"
                  >
                    <Save className="w-3.5 h-3.5" />
                    <span>Save Tour Date</span>
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* Shows List */}
          <div className="rounded-xl border border-[#2A2E3D] bg-[#14161D] divide-y divide-[#2A2E3D] overflow-hidden">
            {shows.map((show) => {
              const city = cities.find((c) => c.id === show.cityId);
              const venue = venues.find((v) => v.id === show.venueId);

              return (
                <div key={show.id} className="p-4 flex items-center justify-between gap-4">
                  <div className="min-w-0">
                    <div className="flex items-center space-x-2">
                      <span className="font-mono text-amber-400 text-xs font-bold">{show.date}</span>
                      <span className="font-bold text-white text-sm">
                        {city ? `${city.name}, ${city.state}` : 'City'} &bull; {venue ? venue.name : 'Venue'}
                      </span>
                      <span className="px-1.5 py-0.2 rounded text-[10px] uppercase font-bold bg-[#1F222E] text-gray-300">
                        {show.status}
                      </span>
                    </div>
                    <div className="text-[11px] text-gray-400 mt-0.5">
                      Age: {show.agePolicy} &bull; Price: {show.priceLabel || 'N/A'} (Verified: {show.priceVerifiedOn})
                    </div>
                  </div>

                  <div className="flex items-center space-x-2 shrink-0">
                    <button
                      onClick={() => handleDuplicate(show)}
                      title="Duplicate show to new date"
                      className="p-1.5 rounded bg-[#1F222E] text-gray-400 hover:text-white"
                    >
                      <Copy className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => {
                        setEditingShow(show);
                        setIsCreating(false);
                      }}
                      className="px-3 py-1.5 rounded bg-[#1F222E] hover:bg-[#2A2E3D] text-xs font-semibold text-gray-200 flex items-center space-x-1"
                    >
                      <Edit className="w-3 h-3 text-amber-400" />
                      <span>Edit</span>
                    </button>
                    <button
                      onClick={() => deleteShow(show.id)}
                      title="Delete show"
                      className="p-1.5 rounded bg-[#1F222E] text-gray-400 hover:text-red-400"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </>
      ) : (
        <div className="space-y-4">
          <div className="flex justify-end">
            {!editingVenue && (
              <button
                onClick={handleStartCreateVenue}
                className="px-4 py-2 text-xs font-bold rounded-md bg-amber-500 text-black hover:bg-amber-400 transition-colors flex items-center space-x-1.5"
              >
                <Plus className="w-4 h-4" />
                <span>Add Venue</span>
              </button>
            )}
          </div>

          {editingVenue && (
            <form
              onSubmit={handleSaveVenue}
              className="p-6 rounded-xl border border-amber-500/40 bg-[#14161D] space-y-4 text-xs"
            >
              <div className="flex justify-between items-center border-b border-[#2A2E3D] pb-3">
                <h2 className="text-sm font-bold text-white uppercase tracking-wider">
                  {isCreatingVenue ? 'Add New Venue' : `Edit Venue: ${editingVenue.name}`}
                </h2>
                <button
                  type="button"
                  onClick={() => {
                    setEditingVenue(null);
                    setIsCreatingVenue(false);
                  }}
                  className="text-gray-400 hover:text-white"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-gray-400">Venue Name *</label>
                  <input
                    type="text"
                    required
                    value={editingVenue.name || ''}
                    onChange={(e) => setEditingVenue({ ...editingVenue, name: e.target.value })}
                    className="w-full px-3 py-2 rounded bg-[#1F222E] border border-[#2A2E3D] text-white"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-gray-400">City Hub *</label>
                  <select
                    value={editingVenue.cityId || ''}
                    onChange={(e) => setEditingVenue({ ...editingVenue, cityId: e.target.value })}
                    className="w-full px-3 py-2 rounded bg-[#1F222E] border border-[#2A2E3D] text-white"
                  >
                    {cities.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}, {c.state}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="text-gray-400">Street Address</label>
                  <input
                    type="text"
                    value={editingVenue.address || ''}
                    onChange={(e) => setEditingVenue({ ...editingVenue, address: e.target.value })}
                    className="w-full px-3 py-2 rounded bg-[#1F222E] border border-[#2A2E3D] text-white"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-gray-400">Capacity Range</label>
                  <input
                    type="text"
                    value={editingVenue.capacityRange || ''}
                    onChange={(e) => setEditingVenue({ ...editingVenue, capacityRange: e.target.value })}
                    placeholder="e.g. 500 - 1,200"
                    className="w-full px-3 py-2 rounded bg-[#1F222E] border border-[#2A2E3D] text-white"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setEditingVenue(null)}
                  className="px-4 py-2 rounded border border-[#2A2E3D] text-gray-400"
                >
                  Cancel
                </button>
                <button type="submit" className="px-5 py-2 rounded bg-amber-500 text-black font-bold">
                  Save Venue
                </button>
              </div>
            </form>
          )}

          <div className="rounded-xl border border-[#2A2E3D] bg-[#14161D] divide-y divide-[#2A2E3D] overflow-hidden">
            {venues.map((v) => {
              const city = cities.find((c) => c.id === v.cityId);
              return (
                <div key={v.id} className="p-4 flex items-center justify-between gap-4">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-white text-sm">{v.name}</span>
                      <span className="text-xs text-amber-400 font-mono">
                        {city ? `${city.name}, ${city.state}` : v.cityId}
                      </span>
                    </div>
                    <p className="text-xs text-gray-400 mt-0.5">
                      {v.address} {v.capacityRange ? `• Capacity: ${v.capacityRange}` : ''}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => {
                        setEditingVenue(v);
                        setIsCreatingVenue(false);
                      }}
                      className="px-3 py-1.5 rounded bg-[#1F222E] text-xs text-gray-200 flex items-center gap-1"
                    >
                      <Edit className="w-3 h-3 text-amber-400" /> Edit
                    </button>
                    <button
                      onClick={() => deleteVenue(v.id)}
                      className="p-1.5 rounded bg-[#1F222E] text-gray-400 hover:text-red-400"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
