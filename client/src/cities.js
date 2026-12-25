/* City profiles for the hotel-owner dashboard.
   NOTE: these are editable *scenario* profiles (a typical booking mix for each city),
   not measured data — the Kaggle dataset has no Indian city column. The model that
   scores them is trained on the real 119,390-booking dataset. */

export const CITY_PROFILES = [
  {
    city: "Bhopal",
    state: "Madhya Pradesh",
    note: "Leisure + government travel, short lead times, low ADR.",
    profile: { hotel: "City Hotel", lead_time: 25, adr: 55, market_segment: "Offline TA/TO", deposit_type: "No Deposit", total_of_special_requests: 1, previous_cancellations: 0, booking_changes: 1, stays_in_week_nights: 2, stays_in_weekend_nights: 1, adults: 2, children: 0, customer_type: "Transient", meal: "BB", arrival_date_month: "July" },
  },
  {
    city: "Indore",
    state: "Madhya Pradesh",
    note: "Business travel + weekend leisure.",
    profile: { hotel: "City Hotel", lead_time: 30, adr: 60, market_segment: "Online TA", deposit_type: "No Deposit", total_of_special_requests: 1, previous_cancellations: 0, booking_changes: 1, stays_in_week_nights: 2, stays_in_weekend_nights: 1, adults: 2, children: 0, customer_type: "Transient", meal: "BB", arrival_date_month: "November" },
  },
  {
    city: "Bengaluru",
    state: "Karnataka",
    note: "Corporate + IT, long lead times, higher ADR.",
    profile: { hotel: "City Hotel", lead_time: 45, adr: 110, market_segment: "Corporate", deposit_type: "No Deposit", total_of_special_requests: 2, previous_cancellations: 0, booking_changes: 2, stays_in_week_nights: 3, stays_in_weekend_nights: 0, adults: 1, children: 0, customer_type: "Transient", meal: "BB", arrival_date_month: "September" },
  },
  {
    city: "Delhi",
    state: "Delhi",
    note: "Mixed business + leisure, heavy online TA share.",
    profile: { hotel: "City Hotel", lead_time: 40, adr: 95, market_segment: "Online TA", deposit_type: "No Deposit", total_of_special_requests: 1, previous_cancellations: 0, booking_changes: 1, stays_in_week_nights: 2, stays_in_weekend_nights: 1, adults: 2, children: 1, customer_type: "Transient", meal: "BB", arrival_date_month: "December" },
  },
  {
    city: "Mumbai",
    state: "Maharashtra",
    note: "Corporate, highest ADR, long lead times.",
    profile: { hotel: "City Hotel", lead_time: 50, adr: 130, market_segment: "Corporate", deposit_type: "No Deposit", total_of_special_requests: 2, previous_cancellations: 0, booking_changes: 2, stays_in_week_nights: 2, stays_in_weekend_nights: 1, adults: 2, children: 0, customer_type: "Transient", meal: "BB", arrival_date_month: "October" },
  },
  {
    city: "Pune",
    state: "Maharashtra",
    note: "IT / corporate hub, weekend leisure.",
    profile: { hotel: "City Hotel", lead_time: 35, adr: 80, market_segment: "Corporate", deposit_type: "No Deposit", total_of_special_requests: 1, previous_cancellations: 0, booking_changes: 1, stays_in_week_nights: 2, stays_in_weekend_nights: 1, adults: 2, children: 0, customer_type: "Transient", meal: "BB", arrival_date_month: "August" },
  },
  {
    city: "Hyderabad",
    state: "Telangana",
    note: "Corporate + conventions, moderate lead time.",
    profile: { hotel: "City Hotel", lead_time: 40, adr: 90, market_segment: "Corporate", deposit_type: "No Deposit", total_of_special_requests: 1, previous_cancellations: 0, booking_changes: 1, stays_in_week_nights: 2, stays_in_weekend_nights: 1, adults: 2, children: 0, customer_type: "Transient", meal: "BB", arrival_date_month: "February" },
  },
  {
    city: "Jaipur",
    state: "Rajasthan",
    note: "Leisure, groups, online TA bookings.",
    profile: { hotel: "Resort Hotel", lead_time: 30, adr: 70, market_segment: "Online TA", deposit_type: "No Deposit", total_of_special_requests: 1, previous_cancellations: 0, booking_changes: 1, stays_in_week_nights: 2, stays_in_weekend_nights: 1, adults: 2, children: 1, customer_type: "Transient-Party", meal: "BB", arrival_date_month: "December" },
  },
  {
    city: "Ahmedabad",
    state: "Gujarat",
    note: "Business travel, short stays.",
    profile: { hotel: "City Hotel", lead_time: 25, adr: 65, market_segment: "Corporate", deposit_type: "No Deposit", total_of_special_requests: 1, previous_cancellations: 0, booking_changes: 1, stays_in_week_nights: 2, stays_in_weekend_nights: 0, adults: 1, children: 0, customer_type: "Transient", meal: "BB", arrival_date_month: "January" },
  },
  {
    city: "Kolkata",
    state: "West Bengal",
    note: "Mixed business + leisure, offline agents.",
    profile: { hotel: "City Hotel", lead_time: 30, adr: 60, market_segment: "Offline TA/TO", deposit_type: "No Deposit", total_of_special_requests: 1, previous_cancellations: 0, booking_changes: 1, stays_in_week_nights: 2, stays_in_weekend_nights: 1, adults: 2, children: 0, customer_type: "Transient", meal: "BB", arrival_date_month: "March" },
  },
  {
    city: "Chennai",
    state: "Tamil Nadu",
    note: "Corporate + medical travel.",
    profile: { hotel: "City Hotel", lead_time: 35, adr: 75, market_segment: "Corporate", deposit_type: "No Deposit", total_of_special_requests: 1, previous_cancellations: 0, booking_changes: 1, stays_in_week_nights: 2, stays_in_weekend_nights: 0, adults: 1, children: 0, customer_type: "Transient", meal: "BB", arrival_date_month: "May" },
  },
  {
    city: "Goa",
    state: "Goa",
    note: "Leisure resort, long lead times, group bookings.",
    profile: { hotel: "Resort Hotel", lead_time: 60, adr: 120, market_segment: "Groups", deposit_type: "No Deposit", total_of_special_requests: 1, previous_cancellations: 0, booking_changes: 1, stays_in_week_nights: 3, stays_in_weekend_nights: 2, adults: 2, children: 1, customer_type: "Transient-Party", meal: "BB", arrival_date_month: "December" },
  },
];

/* Recommended actions a hotel owner can take, keyed by the factor name */
export const ACTIONS = {
  deposit_type_Non_Refund: "Consider a non-refundable rate for long-lead bookings.",
  deposit_type_No_Deposit: "Ask for a deposit on bookings with lead time above 60 days.",
  lead_time: "Send a reconfirmation email at 30 and 7 days before arrival.",
  total_of_special_requests: "Offer a small perk for a special request — guests who ask for one rarely cancel.",
  previous_cancellations: "Flag guests with previous cancellations and take a deposit.",
  required_car_parking_spaces: "Confirm parking with the guest — it is a sign they are serious.",
  market_segment_Groups: "Groups cancel more — take a group deposit and a rooming list deadline.",
  market_segment_Online_TA: "Online TA bookings cancel more — use a stricter rate plan.",
  adr: "Higher ADR bookings cancel more — consider a partial deposit.",
};
