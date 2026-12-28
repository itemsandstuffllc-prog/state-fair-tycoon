/**
 * Addendum 5 must not move an earlier result. These are fingerprints of all 53 earlier tables at 12 seeds, taken from the code as it stood
 * before Addendum 5. The full-size files in results/ were compared byte by byte as well, see Part 5 of the report.
 * Addendum 6 must not move those either, nor the 13 tables of Addendum 5. Their fingerprints were taken just before Addendum 6.
 * The same goes for the 13 tables of Addendum 6, taken just before Addendum 7. The balance switches are off in all of them.
 * The same again for the 14 tables of Addendum 7, taken just before Addendum 8. Nothing from Addendum 8 is bought in any of them.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { toCsv } from '../src/runners/csv.ts';
import { runActsLab } from '../src/runners/acts.ts';
import { runBalanceLab } from '../src/runners/balance.ts';
import { runGroundsLab } from '../src/runners/grounds.ts';
import { runHoursLab } from '../src/runners/hours.ts';
import { runEarlierLab } from '../src/runners/lab.ts';
import type { Lab } from '../src/runners/lab.ts';
import { runLinesLab } from '../src/runners/lines.ts';
import { runMoodLab } from '../src/runners/mood.ts';

const BEFORE: Record<string, string> = {
  '01_baseline_pnl': 'd833dd62a7d4',
  '02_attendance': '254eee38d73e',
  '03_commission': 'a333de07e7a5',
  '04a_gate_price': 'c912f4b856ec',
  '04b_parking_price': 'd1efde84e22d',
  '05_park_and_ride': 'bb3574178f32',
  '06_security': '3ad5c0ac4d0a',
  '06b_security_plans': '107698c52a6c',
  '07_policies': 'df24eccce20f',
  '08_promotions': '746aa4e3b180',
  '09_concerts': 'b0c0776f1abc',
  '10_weather': '28aac522cd5e',
  '11a_loans': '95e815070993',
  '11b_cash': 'aea272403585',
  '12_parcels': '0f59b7c2ce70' /* two plots renamed on December 28, 2026, to their invented names. No number in the table changed. */,
  '13_sales_by_weather': '8fde88937530',
  '14a_hourly_sales': 'be469bf24cbd',
  '14b_queues': 'a610ffefbb43',
  '15_cooling': 'ddba3f893500',
  '16a_rv_hookups': 'ca07832f9fde',
  '16b_rv_fee': '4911b5b5974a',
  '17a_rundown_pnl': '6b4e91e6c0fe',
  '17b_rundown_arc': '932481563f9e',
  '18_rundown_loans': '87d247f617fe',
  '17c_today_systems': 'bdcf4ec93d65',
  '19_grades': '7b543fe2a1f9',
  '20_variety': '887dc8c2706e',
  '21_rides': '09bfe206f5f6',
  '22a_halls': '75f89c2c083e',
  '22b_saturation': '9ac526408f46',
  '23a_own_stands': '6fe2ebb8c947',
  '23b_own_stands_seasons': '539301b76642',
  '24a_sponsor_income': '2aa0fa56977b',
  '24b_sponsor_incident': '357294d21294',
  '24c_deal_length': '500f7de41d85',
  '24d_exclusive': '900a900a0111',
  '25_deal_day': '29494835e4e8',
  '26_deal_days': '5eab04343a78',
  '27_deal_variety': '619d8400817e',
  '28_show_night': '2f31ca6f5a4e',
  '29a_show_schedule': 'b327d8ebbdb3',
  '29b_event_managers': 'df1dddac107f',
  '30_show_trouble': '77bb6d552fa5',
  '31_show_weather': 'cac0bdd5dc9a',
  '32_cards': 'c6953bceb49b',
  '33a_calendars': '82bcd013a403',
  '33b_theme_managers': '7ff52d69f24b',
  '34_placement': '1ac547627968',
  '35a_senior_heat': 'b4f3f18a09cc',
  '35b_college_night': '1ce1d0faf81d',
  '35c_kids_day': '81074e686cf7',
  '35d_veterans_night': '002accde2404',
  '36_repeats': '94adf2762185',
};

const BEFORE_SIX: Record<string, string> = {
  '38a_ride_lines': '596bb0aa71fd',
  '38b_mechanics': '04c847aeae88',
  '39a_theme_lines': 'f388d7f97102',
  '39b_lines_seasons': 'bfa49e8f662a',
  '40a_mood_by_grade': '59772d736f9d',
  '40b_mood_bands': '815a867a6259',
  '41a_warnings': '5f04210db5f8',
  '41b_listening': '4431a7580911',
  '42_acts': '684392036e40',
  '43_ticket_price': '2fc5f06ef08f',
  '44_bills': 'b564af42c4f2',
  '45_grandstand': '1e15d1fbc7ed',
  '37_stepped': '9cc9f2488573',
};
const BEFORE_SEVEN: Record<string, string> = {
  '46a_restrooms': '828e6ee7aec5',
  '46b_restroom_hours': '26f3ca113835',
  '47a_rundown_restrooms': 'eae879a0d530',
  '47b_rent_or_repair': 'c300febc411a',
  '47c_repair_and_grow': 'b0d416c8e6ea',
  '48_attendants': '699e554ce0b6',
  '49_chairlift_crews': '3966473d0517',
  '50_chairlift_price': '924c35213f52',
  '51_butter': 'd156f85916ed',
  '52_dairy': 'f219aa5ad131',
  '53_shade': '04b4db2333a6',
  '54_trees': 'b52989296bbd',
  '54b_all_parts': 'ab97f875897b',
};
const BEFORE_EIGHT: Record<string, string> = {
  '55a_switches': '34d8f7be1794',
  '55b_balanced': '543e1ad88a66',
  '56a_visitor_value': '59cd9d0812b6',
  '56b_repairs': 'd4733e58c56a',
  '57_commission': 'cd18d2fd9993',
  '58_storm_clause': '0638316919d9',
  '59_chaperone': '60527a0b436c',
  '60_booth_rent': 'a007b51a8c59',
  '61a_coverage': '8e833fb3dd30',
  '61b_loan_warning': 'e725445104b6',
  '62_hall_mix': 'c34807598cb8',
  '63_carnival': '5410c5a7ab22',
  '64_cooling': '1b942e3018e6',
  '65_free_settings': 'f228f0d57fd6',
};
const prints = (labs: Lab[]) => Object.fromEntries(labs.flatMap((l) => l.tables).map((t) => [t.id, createHash('sha256').update(toCsv(t)).digest('hex').slice(0, 12)]));

test('every result table from the spec and Addenda 1 to 4 is unchanged', () => assert.deepEqual(prints([runEarlierLab(12)]), BEFORE));
test('every result table from Addendum 5 is unchanged', () => assert.deepEqual(prints([runLinesLab(12), runMoodLab(12), runActsLab(12), runHoursLab(12)]), BEFORE_SIX));
test('every result table from Addendum 6 is unchanged', () => assert.deepEqual(prints([runGroundsLab(12)]), BEFORE_SEVEN));
test('every result table from Addendum 7 is unchanged', () => assert.deepEqual(prints([runBalanceLab(12)]), BEFORE_EIGHT));
