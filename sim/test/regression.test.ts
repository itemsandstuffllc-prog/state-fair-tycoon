/**
 * Addendum 5 must not move an earlier result. These are fingerprints of all 53 earlier tables at 12 seeds, taken from the code as it stood
 * before Addendum 5. The full-size files in results/ were compared byte by byte as well, see Part 5 of the report.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { toCsv } from '../src/runners/csv.ts';
import { runEarlierLab } from '../src/runners/lab.ts';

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
  '12_parcels': '4d46aff7581c',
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

test('every result table from the spec and Addenda 1 to 4 is unchanged', () => {
  const now = Object.fromEntries(runEarlierLab(12).tables.map((t) => [t.id, createHash('sha256').update(toCsv(t)).digest('hex').slice(0, 12)]));
  assert.deepEqual(now, BEFORE);
});
