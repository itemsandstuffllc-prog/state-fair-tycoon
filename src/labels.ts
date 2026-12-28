import type { CostLines, IncidentKind, RestroomLine, RevenueLines, SatisfactionLine, Weather } from '@sim/core/types.ts';

// Plain words for the simulation's keys. The types make the build fail if the simulation adds a key that has no words here.

/** Names for the kinds of weather. */
export const WEATHER_LABELS: Record<Weather, string> = { fine: 'Fine', normal: 'Normal', hot: 'Hot', rain: 'Rain', storm: 'Storm' };

/** Names for the kinds of trouble, as they read in the middle of a sentence. */
export const INCIDENT_LABELS: Record<IncidentKind, string> = { vandalism: 'vandalism', brawl: 'fight', panic: 'crowd panic' };

/** The simulation's six zones, in its order. Plain descriptions, since its own names are placeholders. */
export const ZONE_LABELS: readonly string[] = ['Gate Plaza', 'Food Row', 'Midway', "Kids' Rides and Park", 'Barns and Exhibits', 'Concert Hall'];

/** Names for the lines of the satisfaction score. */
export const SATISFACTION_LABELS: Record<SatisfactionLine | RestroomLine, string> = {
  start: 'Starting score', landmarks: 'Landmarks', shows: 'Concerts', food: 'Food on offer', clean: 'Clean grounds', fineDay: 'Fine weather',
  extras: 'Extras', crowding: 'Crowding', gateQueue: 'Line at the gate', foodQueue: 'Food lines', litter: 'Litter', heat: 'Heat',
  price: 'Gate price', menuPrice: 'Menu prices', parkingPrice: 'Parking price', fullLots: 'Full parking lots', rides: 'Rides out of order',
  patrols: 'Too few day patrols', incidents: 'Trouble', busRide: 'Bus ride in', complaints: 'Complaints', shabby: 'Shabby grounds',
  halls: 'Exhibit halls', ownStands: "The fair's own stands", familyRides: 'Too few family rides', dealDay: 'Food deal day',
  show: 'Closing show', exitQueue: 'Traffic going home', rideQueue: 'Ride lines', restroomLines: 'Restroom lines',
  restroomCondition: 'Restroom condition',
};

/** Names for the season's income lines. */
export const REVENUE_LABELS: Record<keyof RevenueLines, string> = {
  gate: 'Gate', parking: 'Parking', foodCommission: 'Food commission', boothRent: 'Booth rent', rainGear: 'Rain gear', midwayShare: 'Share of rides',
  concerts: 'Concert tickets', sponsorship: 'Sponsors', rentals: 'Rentals', camping: 'Camping', rvFees: 'Vendor RV fees', ownStands: "The fair's own stands",
  chairlift: 'Chairlift', dairy: 'Dairy counter',
};

/** Names for the season's cost lines. */
export const COST_LABELS: Record<keyof CostLines, string> = {
  wages: 'Wages', security: 'Security', sanitation: 'Cleaning', entertainment: 'Concerts and stages', buses: 'Park and ride buses', utilities: 'Utilities',
  marketing: 'Marketing', insurance: 'Insurance', overhead: 'Overhead', premiums: 'Livestock prizes', cooling: 'Cooling stations', policies: 'Safety rules',
  incidents: 'Trouble and heat illness', parcelUpkeep: 'Land upkeep', ownStands: "The fair's own stands", show: 'Closing shows', themes: 'Theme days',
  restrooms: 'Restrooms', chairlift: 'Chairlift crew', butter: 'Butter display', dairy: 'Dairy counter',
  carnival: 'Carnival guarantee',
};
